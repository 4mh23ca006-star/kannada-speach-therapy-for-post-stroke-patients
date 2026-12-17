import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createKannadaSpeechSession,
  getSpeechRecognitionErrorMessage,
  isSpeechRecognitionSupported,
} from "../lib/kannadaSpeechRecognition";

type MockAlternative = { transcript: string; confidence: number };

class MockSpeechRecognitionResult extends Array<MockAlternative> {
  isFinal = true;
}

type MockSpeechEvent = {
  resultIndex: number;
  results: MockSpeechRecognitionResult[];
};

class MockSpeechRecognition {
  static instance: MockSpeechRecognition;
  lang = "";
  continuous = false;
  interimResults = false;
  maxAlternatives = 0;
  onresult: ((event: MockSpeechEvent) => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  start = vi.fn();
  stop = vi.fn();

  constructor() {
    MockSpeechRecognition.instance = this;
  }
}

describe("createKannadaSpeechSession", () => {
  afterEach(() => {
    Reflect.deleteProperty(window, "SpeechRecognition");
    vi.useRealTimers();
  });

  it("waits for the final browser result after stop, including low-confidence Kannada", async () => {
    vi.useFakeTimers();
    Object.defineProperty(window, "SpeechRecognition", {
      configurable: true,
      value: MockSpeechRecognition,
    });

    const session = createKannadaSpeechSession();
    session.start();
    const stopped = session.stop();
    const recognition = MockSpeechRecognition.instance;
    const result = new MockSpeechRecognitionResult();
    result.push({ transcript: "ಕ", confidence: 0 });

    await vi.advanceTimersByTimeAsync(500);
    recognition.onresult?.({
      resultIndex: 0,
      results: [result],
    });
    recognition.onend?.();

    await expect(stopped).resolves.toBe("ಕ");
    expect(recognition.stop).toHaveBeenCalledOnce();
  });

  it("reports browser recognition errors so the UI can guide the user", () => {
    Object.defineProperty(window, "SpeechRecognition", {
      configurable: true,
      value: MockSpeechRecognition,
    });

    const session = createKannadaSpeechSession();
    session.start();
    MockSpeechRecognition.instance.onerror?.({ error: "not-allowed" });

    expect(session.getError()).toBe("not-allowed");
    expect(getSpeechRecognitionErrorMessage(session.getError(), "en")).toContain("browser settings");
  });

  it("detects unsupported browsers and provides a compatible-browser instruction", () => {
    expect(isSpeechRecognitionSupported()).toBe(false);
    expect(getSpeechRecognitionErrorMessage("unsupported", "en")).toContain("Chrome or Edge");
  });
});
