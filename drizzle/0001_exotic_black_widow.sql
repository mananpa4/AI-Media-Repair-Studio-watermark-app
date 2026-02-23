CREATE TABLE `processedFiles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`originalFileName` varchar(255) NOT NULL,
	`originalFileKey` varchar(512) NOT NULL,
	`originalFileUrl` text NOT NULL,
	`processedFileKey` varchar(512),
	`processedFileUrl` text,
	`fileType` enum('audio','video','image') NOT NULL,
	`mimeType` varchar(100) NOT NULL,
	`fileSize` int NOT NULL,
	`processingStatus` enum('pending','processing','completed','failed') NOT NULL DEFAULT 'pending',
	`processingError` text,
	`processingDuration` int,
	`processingSettings` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `processedFiles_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `processingTasks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`fileId` int NOT NULL,
	`taskType` enum('audio_denoise','image_inpaint','video_process') NOT NULL,
	`progress` int NOT NULL DEFAULT 0,
	`totalFrames` int,
	`processedFrames` int DEFAULT 0,
	`status` enum('pending','processing','completed','failed') NOT NULL DEFAULT 'pending',
	`error` text,
	`startedAt` timestamp,
	`completedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `processingTasks_id` PRIMARY KEY(`id`)
);
