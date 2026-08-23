import Anthropic from "@anthropic-ai/sdk";
import { Injectable, Logger, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

export interface AiChatMessage {
  role: "user" | "assistant";
  content: string;
}

/**
 * Thin wrapper around the Anthropic Messages API. Everything that needs Claude
 * goes through here so the model, key handling and error shape stay in one place.
 */
@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private client: Anthropic | null = null;

  constructor(private readonly configService: ConfigService) {}

  get isConfigured(): boolean {
    return Boolean(this.configService.get<string>("ai.apiKey"));
  }

  /**
   * Streams the assistant reply as plain text chunks, in order.
   */
  async *streamChat(
    messages: AiChatMessage[],
    systemPrompt: string,
  ): AsyncGenerator<string, void, undefined> {
    const client = this.getClient();

    const stream = client.messages.stream({
      model: this.configService.get<string>("ai.model") as string,
      max_tokens: this.configService.get<number>("ai.maxTokens") as number,
      system: systemPrompt,
      messages,
    });

    try {
      for await (const event of stream) {
        if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
          yield event.delta.text;
        }
      }
    } catch (error) {
      this.logger.error(`Claude stream failed: ${String(error)}`);
      throw this.toHttpException(error);
    }
  }

  /** Non-streaming completion, for background jobs such as document review. */
  async complete(messages: AiChatMessage[], systemPrompt: string): Promise<string> {
    const client = this.getClient();

    try {
      const response = await client.messages.create({
        model: this.configService.get<string>("ai.model") as string,
        max_tokens: this.configService.get<number>("ai.maxTokens") as number,
        system: systemPrompt,
        messages,
      });

      return response.content
        .filter((block): block is Anthropic.TextBlock => block.type === "text")
        .map((block) => block.text)
        .join("");
    } catch (error) {
      this.logger.error(`Claude request failed: ${String(error)}`);
      throw this.toHttpException(error);
    }
  }

  /**
   * Runs a one-shot analysis of a PDF or image and returns the model's
   * structured answer. The result is forced through `tool` so the shape is
   * validated by the API instead of parsed out of prose.
   */
  async analyzeFile<T>({
    base64,
    mimeType,
    systemPrompt,
    userPrompt,
    tool,
  }: {
    base64: string;
    mimeType: string;
    systemPrompt: string;
    userPrompt: string;
    tool: { name: string; description: string; input_schema: Anthropic.Tool.InputSchema };
  }): Promise<T> {
    const client = this.getClient();

    const fileBlock: Anthropic.ContentBlockParam =
      mimeType === "application/pdf"
        ? {
            type: "document",
            source: { type: "base64", media_type: "application/pdf", data: base64 },
          }
        : {
            type: "image",
            source: {
              type: "base64",
              media_type: mimeType as "image/png" | "image/jpeg" | "image/webp",
              data: base64,
            },
          };

    try {
      const response = await client.messages.create({
        model: this.configService.get<string>("ai.model") as string,
        max_tokens: this.configService.get<number>("ai.maxTokens") as number,
        system: systemPrompt,
        tools: [tool],
        tool_choice: { type: "tool", name: tool.name },
        messages: [{ role: "user", content: [fileBlock, { type: "text", text: userPrompt }] }],
      });

      const toolUse = response.content.find(
        (block): block is Anthropic.ToolUseBlock => block.type === "tool_use",
      );
      if (!toolUse) {
        throw new Error("Claude returned no structured result");
      }

      return toolUse.input as T;
    } catch (error) {
      this.logger.error(`Claude file analysis failed: ${String(error)}`);
      throw this.toHttpException(error);
    }
  }

  private getClient(): Anthropic {
    const apiKey = this.configService.get<string>("ai.apiKey");
    if (!apiKey) {
      throw new ServiceUnavailableException(
        "The AI assistant is not configured on this server yet.",
      );
    }
    this.client ??= new Anthropic({ apiKey });
    return this.client;
  }

  private toHttpException(error: unknown): Error {
    if (error instanceof Anthropic.RateLimitError) {
      return new ServiceUnavailableException(
        "The AI assistant is busy right now. Please try again in a moment.",
      );
    }
    if (error instanceof Anthropic.APIError) {
      return new ServiceUnavailableException("The AI assistant is unavailable right now.");
    }
    return error instanceof Error ? error : new Error(String(error));
  }
}
