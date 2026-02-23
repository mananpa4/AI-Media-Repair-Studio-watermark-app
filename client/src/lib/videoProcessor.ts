/**
 * Video Processing Module
 * Handles watermark removal from video files frame by frame
 */

export interface VideoProcessingOptions {
  startFrame?: number;
  endFrame?: number;
  inpaintIntensity?: number;
  skipFrames?: number;
}

export interface VideoMetadata {
  duration: number;
  fps: number;
  width: number;
  height: number;
  totalFrames: number;
  codec: string;
}

/**
 * Extract metadata from video
 */
export async function getVideoMetadata(file: File): Promise<VideoMetadata> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    
    video.onloadedmetadata = () => {
      const duration = video.duration;
      const fps = 30;
      const totalFrames = Math.floor(duration * fps);
      
      resolve({
        duration,
        fps,
        width: video.videoWidth,
        height: video.videoHeight,
        totalFrames,
        codec: "h264",
      });
      
      URL.revokeObjectURL(video.src);
    };
    
    video.onerror = () => {
      reject(new Error("Failed to load video metadata"));
    };
    
    video.src = URL.createObjectURL(file);
  });
}

/**
 * Extract frames from video
 */
export async function extractFrames(
  file: File,
  options: VideoProcessingOptions = {},
  onProgress?: (progress: number) => void
): Promise<ImageData[]> {
  const { startFrame = 0, endFrame, skipFrames = 1 } = options;
  
  const metadata = await getVideoMetadata(file);
  const end = endFrame || metadata.totalFrames;
  
  const video = document.createElement("video");
  const canvas = document.createElement("canvas");
  canvas.width = metadata.width;
  canvas.height = metadata.height;
  
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Cannot get canvas context");
  
  const frames: ImageData[] = [];
  
  return new Promise((resolve, reject) => {
    video.onloadedmetadata = () => {
      const frameCount = Math.ceil((end - startFrame) / skipFrames);
      let currentFrame = startFrame;
      
      const extractNextFrame = () => {
        if (currentFrame >= end) {
          URL.revokeObjectURL(video.src);
          resolve(frames);
          return;
        }
        
        video.currentTime = currentFrame / metadata.fps;
        
        video.onseeked = () => {
          ctx.drawImage(video, 0, 0);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          frames.push(imageData);
          
          currentFrame += skipFrames;
          const progress = ((currentFrame - startFrame) / frameCount) * 100;
          onProgress?.(Math.min(progress, 100));
          
          setTimeout(extractNextFrame, 10);
        };
      };
      
      extractNextFrame();
    };
    
    video.onerror = () => {
      reject(new Error("Failed to load video"));
    };
    
    video.src = URL.createObjectURL(file);
  });
}

/**
 * Reconstruct video from processed frames
 */
export async function reconstructVideo(
  frames: ImageData[],
  metadata: VideoMetadata,
  outputFormat: string = "video/webm"
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = metadata.width;
  canvas.height = metadata.height;
  
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Cannot get canvas context");
  
  const stream = canvas.captureStream(metadata.fps);
  const mediaRecorder = new MediaRecorder(stream, {
    mimeType: outputFormat,
    videoBitsPerSecond: 5000000,
  });
  
  const chunks: BlobPart[] = [];
  
  return new Promise((resolve, reject) => {
    mediaRecorder.ondataavailable = (event) => {
      chunks.push(event.data);
    };
    
    mediaRecorder.onstop = () => {
      const blob = new Blob(chunks, { type: outputFormat });
      resolve(blob);
    };
    
    mediaRecorder.onerror = () => {
      reject(new Error("Failed to record video"));
    };
    
    mediaRecorder.start();
    
    const frameInterval = 1000 / metadata.fps;
    let frameIndex = 0;
    
    const drawNextFrame = () => {
      if (frameIndex >= frames.length) {
        mediaRecorder.stop();
        return;
      }
      
      const imageData = frames[frameIndex];
      ctx.putImageData(imageData, 0, 0);
      frameIndex++;
      
      setTimeout(drawNextFrame, frameInterval);
    };
    
    drawNextFrame();
  });
}

/**
 * Process video by removing watermarks frame by frame
 */
export async function processVideo(
  file: File,
  processingFn: (imageData: ImageData) => Promise<ImageData>,
  options: VideoProcessingOptions = {},
  onProgress?: (progress: number) => void
): Promise<Blob> {
  const metadata = await getVideoMetadata(file);
  
  onProgress?.(5);
  
  const frames = await extractFrames(file, options, (p) => onProgress?.(5 + p * 0.6));
  
  onProgress?.(65);
  
  const processedFrames: ImageData[] = [];
  for (let i = 0; i < frames.length; i++) {
    const processed = await processingFn(frames[i]);
    processedFrames.push(processed);
    
    const progress = 65 + (i / frames.length) * 30;
    onProgress?.(progress);
  }
  
  onProgress?.(95);
  
  const outputBlob = await reconstructVideo(processedFrames, metadata);
  
  onProgress?.(100);
  
  return outputBlob;
}

/**
 * Create a thumbnail from video
 */
export async function getVideoThumbnail(file: File, timeOffset: number = 0): Promise<Blob> {
  const video = document.createElement("video");
  const canvas = document.createElement("canvas");
  
  return new Promise((resolve, reject) => {
    video.onloadedmetadata = () => {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      video.currentTime = Math.min(timeOffset, video.duration);
      
      video.onseeked = () => {
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Cannot get canvas context"));
          return;
        }
        
        ctx.drawImage(video, 0, 0);
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else reject(new Error("Failed to create thumbnail"));
            URL.revokeObjectURL(video.src);
          },
          "image/jpeg",
          0.8
        );
      };
    };
    
    video.onerror = () => {
      reject(new Error("Failed to load video"));
    };
    
    video.src = URL.createObjectURL(file);
  });
}
