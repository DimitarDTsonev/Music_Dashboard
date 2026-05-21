import { recordIntegrationLog, getIntegrationLogs, clearIntegrationLogs } from "../integration-log.service";
import type { IntegrationLogEntry } from "../integration-log.service";

describe("Integration Log Service", () => {
  beforeEach(() => {
    clearIntegrationLogs();
  });

  describe("recordIntegrationLog", () => {
    it("should record a log entry with generated ID and timestamp", () => {
      const log = recordIntegrationLog({
        service: "spotify",
        action: "search",
        status: "success",
        detail: "Found 8 tracks",
      });

      expect(log.id).toBeGreaterThan(0);
      expect(log.at).toBeDefined();
      expect(new Date(log.at)).toBeInstanceOf(Date);
      expect(log.service).toBe("spotify");
      expect(log.action).toBe("search");
      expect(log.status).toBe("success");
      expect(log.detail).toBe("Found 8 tracks");
    });

    it("should increment IDs", () => {
      const log1 = recordIntegrationLog({
        service: "spotify",
        action: "token",
        status: "started",
      });

      const log2 = recordIntegrationLog({
        service: "youtube",
        action: "search",
        status: "success",
      });

      expect(log2.id).toBeGreaterThan(log1.id);
    });

    it("should add new logs to the front of the list", () => {
      recordIntegrationLog({
        service: "spotify",
        action: "search",
        status: "success",
        detail: "First",
      });

      recordIntegrationLog({
        service: "youtube",
        action: "search",
        status: "success",
        detail: "Second",
      });

      const logs = getIntegrationLogs();
      expect(logs[0].detail).toBe("Second");
      expect(logs[1].detail).toBe("First");
    });

    it("should maintain max 80 logs", () => {
      for (let i = 0; i < 100; i++) {
        recordIntegrationLog({
          service: "dashboard",
          action: "test",
          status: "success",
          detail: `Log ${i}`,
        });
      }

      const logs = getIntegrationLogs();
      expect(logs.length).toBeLessThanOrEqual(80);
    });
  });

  describe("getIntegrationLogs", () => {
    it("should return empty array initially", () => {
      const logs = getIntegrationLogs();
      expect(Array.isArray(logs)).toBe(true);
      expect(logs.length).toBe(0);
    });

    it("should return all logged entries", () => {
      recordIntegrationLog({
        service: "spotify",
        action: "search",
        status: "success",
      });

      recordIntegrationLog({
        service: "youtube",
        action: "match",
        status: "error",
      });

      const logs = getIntegrationLogs();
      expect(logs.length).toBe(2);
    });
  });

  describe("clearIntegrationLogs", () => {
    it("should clear all logs and reset ID counter", () => {
      recordIntegrationLog({
        service: "spotify",
        action: "search",
        status: "success",
      });

      clearIntegrationLogs();

      expect(getIntegrationLogs().length).toBe(0);

      const newLog = recordIntegrationLog({
        service: "youtube",
        action: "search",
        status: "success",
      });

      expect(newLog.id).toBe(1);
    });
  });
});
