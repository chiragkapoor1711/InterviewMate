import { useCallback, useEffect, useRef, useState } from "react";

function getSpeechRecognitionClass() {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

const ERROR_MESSAGES = {
  "not-allowed":
    "Microphone permission was denied. Allow mic access in browser settings or type your answer below.",
  "service-not-allowed":
    "Speech recognition service is unavailable. Please type your answer below.",
  "audio-capture":
    "No microphone was detected. Connect a microphone or use the text editor below.",
  "no-speech":
    "No speech was detected. Try speaking closer to the microphone or type your answer.",
  network:
    "Network error during speech recognition. You can continue typing your answer below.",
};

export function useSpeechToText() {
  const RecognitionClass = getSpeechRecognitionClass();
  const isSupported = Boolean(RecognitionClass);

  const recognitionRef = useRef(null);
  const receivedTranscriptRef = useRef(false);

  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [error, setError] = useState(null);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors when already stopped
      }
    }
    setIsListening(false);
    setInterimTranscript("");
  }, []);

  const startListening = useCallback(
    (onFinalTranscript, lang = "en-US") => {
      if (!RecognitionClass) {
        setError(
          "Speech-to-Text is not supported in this browser. Please use the text editor."
        );
        return;
      }

      setError(null);
      setInterimTranscript("");
      receivedTranscriptRef.current = false;

      try {
        const recognition = new RecognitionClass();
        recognition.lang = lang;
        recognition.continuous = true;
        recognition.interimResults = true;

        recognition.onstart = () => {
          setIsListening(true);
        };

        recognition.onresult = (event) => {
          let finalChunk = "";
          let interimChunk = "";

          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            const transcript = event.results[i][0]?.transcript || "";
            if (event.results[i].isFinal) {
              finalChunk += transcript;
            } else {
              interimChunk += transcript;
            }
          }

          setInterimTranscript(interimChunk.trim());

          if (finalChunk.trim()) {
            receivedTranscriptRef.current = true;
            onFinalTranscript?.(finalChunk.trim());
          }
        };

        recognition.onerror = (event) => {
          const msg =
            ERROR_MESSAGES[event.error] ||
            "Speech recognition encountered an error. You can type your answer below.";
          setError(msg);
          setIsListening(false);
          setInterimTranscript("");
        };

        recognition.onend = () => {
          setIsListening(false);
          setInterimTranscript("");
          if (!receivedTranscriptRef.current) {
            // Leave any prior specific error intact; don't overwrite with generic message
          }
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch {
        setError(
          "Could not start microphone recording. Please type your answer below."
        );
        setIsListening(false);
      }
    },
    [RecognitionClass]
  );

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup errors
        }
      }
    };
  }, []);

  return {
    isSupported,
    isListening,
    interimTranscript,
    error,
    clearError: () => setError(null),
    startListening,
    stopListening,
  };
}
