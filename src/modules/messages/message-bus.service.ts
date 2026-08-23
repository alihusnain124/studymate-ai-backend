import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import Redis from "ioredis";
import { Observable, Subject, filter, map } from "rxjs";
import { REDIS_CLIENT } from "../../redis/redis.constants";
import { ApplicationMessage } from "./entities/application-message.entity";

const CHANNEL_PREFIX = "application-messages";
const CHANNEL_PATTERN = `${CHANNEL_PREFIX}:*`;

interface BusEvent {
  applicationId: string;
  message: ApplicationMessage;
}

/**
 * Fans new messages out to every open SSE stream. Redis pub/sub rather than an
 * in-process emitter, so a message sent on one API instance reaches listeners
 * connected to another.
 */
@Injectable()
export class MessageBusService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MessageBusService.name);
  private readonly events = new Subject<BusEvent>();
  private subscriber: Redis | null = null;

  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  async onModuleInit(): Promise<void> {
    // A subscribed ioredis connection can't run normal commands — use its own.
    this.subscriber = this.redis.duplicate();
    await this.subscriber.psubscribe(CHANNEL_PATTERN);

    this.subscriber.on("pmessage", (_pattern, channel: string, payload: string) => {
      try {
        this.events.next({
          applicationId: channel.slice(CHANNEL_PREFIX.length + 1),
          message: JSON.parse(payload) as ApplicationMessage,
        });
      } catch (error) {
        this.logger.warn(`Dropped malformed message on ${channel}: ${String(error)}`);
      }
    });
  }

  async onModuleDestroy(): Promise<void> {
    this.events.complete();
    await this.subscriber?.quit();
  }

  async publish(message: ApplicationMessage): Promise<void> {
    await this.redis.publish(
      `${CHANNEL_PREFIX}:${message.applicationId}`,
      JSON.stringify(message),
    );
  }

  subscribe(applicationId: string): Observable<ApplicationMessage> {
    return this.events.pipe(
      filter((event) => event.applicationId === applicationId),
      map((event) => event.message),
    );
  }
}
