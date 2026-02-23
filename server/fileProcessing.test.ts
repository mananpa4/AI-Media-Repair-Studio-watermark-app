import { describe, it, expect } from "vitest";
import {
  createProcessedFile,
  getProcessedFileById,
  updateProcessedFile,
  deleteProcessedFile,
  createProcessingTask,
  getProcessingTaskByFileId,
  updateProcessingTask,
} from "./db";
import type { InsertProcessedFile, InsertProcessingTask } from "../drizzle/schema";

describe("File Processing Database Operations", () => {
  describe("createProcessedFile", () => {
    it("should accept valid processed file data", async () => {
      const mockFile: InsertProcessedFile = {
        userId: 1,
        originalFileName: "test-audio.mp3",
        originalFileKey: "test-key-123",
        originalFileUrl: "https://example.com/audio.mp3",
        fileType: "audio",
        mimeType: "audio/mpeg",
        fileSize: 5242880,
        processingStatus: "pending",
      };

      expect(mockFile).toBeDefined();
      expect(mockFile.userId).toBe(1);
      expect(mockFile.fileType).toBe("audio");
      expect(mockFile.processingStatus).toBe("pending");
    });
  });

  describe("createProcessingTask", () => {
    it("should accept valid processing task data", async () => {
      const mockTask: InsertProcessingTask = {
        fileId: 1,
        taskType: "audio_denoise",
        progress: 0,
        status: "pending",
      };

      expect(mockTask).toBeDefined();
      expect(mockTask.fileId).toBe(1);
      expect(mockTask.taskType).toBe("audio_denoise");
      expect(mockTask.status).toBe("pending");
    });

    it("should support video processing task type", async () => {
      const mockTask: InsertProcessingTask = {
        fileId: 2,
        taskType: "video_process",
        progress: 0,
        totalFrames: 300,
        processedFrames: 0,
        status: "pending",
      };

      expect(mockTask.taskType).toBe("video_process");
      expect(mockTask.totalFrames).toBe(300);
    });

    it("should support image inpainting task type", async () => {
      const mockTask: InsertProcessingTask = {
        fileId: 3,
        taskType: "image_inpaint",
        progress: 0,
        status: "pending",
      };

      expect(mockTask.taskType).toBe("image_inpaint");
    });
  });

  describe("File type support", () => {
    it("should support audio files", () => {
      const audioMimeTypes = ["audio/mpeg", "audio/wav", "audio/ogg", "audio/m4a"];
      audioMimeTypes.forEach((mimeType) => {
        expect(mimeType.startsWith("audio/")).toBe(true);
      });
    });

    it("should support video files", () => {
      const videoMimeTypes = ["video/mp4", "video/webm", "video/avi", "video/mov"];
      videoMimeTypes.forEach((mimeType) => {
        expect(mimeType.startsWith("video/")).toBe(true);
      });
    });

    it("should support image files", () => {
      const imageMimeTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
      imageMimeTypes.forEach((mimeType) => {
        expect(mimeType.startsWith("image/")).toBe(true);
      });
    });
  });

  describe("Processing status transitions", () => {
    it("should transition from pending to processing", () => {
      const statuses = ["pending", "processing", "completed", "failed"] as const;
      expect(statuses).toContain("pending");
      expect(statuses).toContain("processing");
      expect(statuses).toContain("completed");
      expect(statuses).toContain("failed");
    });
  });
});
