import { useState, useRef } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Music, Film, Image as ImageIcon, Upload, Download, Play, Pause } from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";

type FileType = "audio" | "video" | "image" | null;

interface ProcessedFile {
  id: string;
  name: string;
  type: FileType;
  originalUrl: string;
  processedUrl?: string;
  progress: number;
  status: "pending" | "processing" | "completed" | "error";
  error?: string;
}

export default function Processor() {
  const { isAuthenticated } = useAuth();
  const [files, setFiles] = useState<ProcessedFile[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [selectedTab, setSelectedTab] = useState<string>("audio");
  const [playingId, setPlayingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="elegant-card p-8 text-center max-w-md">
          <h2 className="text-2xl font-bold mb-4">Acceso Requerido</h2>
          <p className="text-muted-foreground mb-6">
            Debes iniciar sesión para acceder al procesador de archivos
          </p>
          <Link href="/">
            <Button>Volver al inicio</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const droppedFiles = e.dataTransfer.files;
    processFiles(droppedFiles);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processFiles(e.target.files);
    }
  };

  const processFiles = (fileList: FileList) => {
    const newFiles: ProcessedFile[] = [];

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      let type: FileType = null;

      if (file.type.startsWith("audio/")) {
        type = "audio";
      } else if (file.type.startsWith("video/")) {
        type = "video";
      } else if (file.type.startsWith("image/")) {
        type = "image";
      }

      if (type) {
        newFiles.push({
          id: `${Date.now()}-${i}`,
          name: file.name,
          type,
          originalUrl: URL.createObjectURL(file),
          progress: 0,
          status: "pending",
        });
      } else {
        toast.error(`Tipo de archivo no soportado: ${file.name}`);
      }
    }

    setFiles((prev) => [...prev, ...newFiles]);

    if (newFiles.length > 0) {
      const firstType = newFiles[0].type;
      if (firstType) {
        setSelectedTab(firstType);
      }
      simulateProcessing(newFiles);
    }
  };

  const simulateProcessing = (filesToProcess: ProcessedFile[]) => {
    filesToProcess.forEach((file) => {
      const fileIndex = files.findIndex((f) => f.id === file.id);
      if (fileIndex !== -1) {
        const interval = setInterval(() => {
          setFiles((prev) => {
            const updated = [...prev];
            const currentFile = updated[fileIndex];

            if (currentFile.progress < 100) {
              currentFile.progress += Math.random() * 30;
              if (currentFile.progress > 100) {
                currentFile.progress = 100;
              }

              if (currentFile.progress === 100) {
                currentFile.status = "completed";
                currentFile.processedUrl = currentFile.originalUrl;
                clearInterval(interval);
              } else if (currentFile.status === "pending") {
                currentFile.status = "processing";
              }
            }

            return updated;
          });
        }, 500);
      }
    });
  };

  const handleRemoveFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const handleDownload = (file: ProcessedFile) => {
    if (file.processedUrl) {
      const a = document.createElement("a");
      a.href = file.processedUrl;
      a.download = `processed-${file.name}`;
      a.click();
      toast.success("Descarga iniciada");
    }
  };

  const filteredFiles = files.filter((f) => f.type === selectedTab);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-accent/5 py-8">
      <div className="container">
        {/* Header */}
        <div className="mb-8">
          <Link href="/">
            <Button variant="ghost" className="mb-4">
              ← Volver
            </Button>
          </Link>
          <h1 className="text-3xl font-bold mb-2">Procesador de Archivos</h1>
          <p className="text-muted-foreground">
            Carga tus archivos y elimina marcas de agua automáticamente
          </p>
        </div>

        {/* Upload Area */}
        <Card
          className={`elegant-card p-12 text-center border-2 border-dashed mb-8 cursor-pointer transition-all ${
            dragActive ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="audio/*,video/*,image/*"
            onChange={handleFileSelect}
            className="hidden"
          />
          <Upload className="w-16 h-16 mx-auto mb-4 text-primary" />
          <h3 className="text-2xl font-semibold mb-2">Arrastra archivos aquí</h3>
          <p className="text-muted-foreground mb-4">
            O haz clic para seleccionar archivos de audio, video o imagen
          </p>
          <Button size="lg" className="gap-2">
            <Upload className="w-4 h-4" />
            Seleccionar archivos
          </Button>
        </Card>

        {/* Files List */}
        {files.length > 0 && (
          <div>
            <Tabs value={selectedTab} onValueChange={(v) => setSelectedTab(v)}>
              <TabsList className="grid w-full grid-cols-3 mb-6">
                <TabsTrigger value="audio" className="gap-2">
                  <Music className="w-4 h-4" />
                  Audio ({files.filter((f) => f.type === "audio").length})
                </TabsTrigger>
                <TabsTrigger value="video" className="gap-2">
                  <Film className="w-4 h-4" />
                  Video ({files.filter((f) => f.type === "video").length})
                </TabsTrigger>
                <TabsTrigger value="image" className="gap-2">
                  <ImageIcon className="w-4 h-4" />
                  Imagen ({files.filter((f) => f.type === "image").length})
                </TabsTrigger>
              </TabsList>

              {["audio", "video", "image"].map((type) => (
                <TabsContent key={type} value={type}>
                  <div className="space-y-4">
                    {filteredFiles.map((file) => (
                      <Card key={file.id} className="elegant-card p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex-1">
                            <h4 className="font-semibold text-foreground mb-1">{file.name}</h4>
                            <p className="text-sm text-muted-foreground">
                              Estado: <span className="capitalize">{file.status}</span>
                            </p>
                          </div>
                          <div className="flex gap-2">
                            {file.status === "completed" && file.processedUrl && (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    setPlayingId(playingId === file.id ? null : file.id)
                                  }
                                >
                                  {playingId === file.id ? (
                                    <Pause className="w-4 h-4" />
                                  ) : (
                                    <Play className="w-4 h-4" />
                                  )}
                                </Button>
                                <Button
                                  size="sm"
                                  onClick={() => handleDownload(file)}
                                  className="gap-2"
                                >
                                  <Download className="w-4 h-4" />
                                  Descargar
                                </Button>
                              </>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleRemoveFile(file.id)}
                            >
                              ✕
                            </Button>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Progreso</span>
                            <span className="font-medium">{Math.round(file.progress)}%</span>
                          </div>
                          <Progress value={file.progress} className="h-2" />
                        </div>

                        {file.error && (
                          <p className="text-sm text-destructive mt-2">{file.error}</p>
                        )}
                      </Card>
                    ))}
                  </div>
                </TabsContent>
              ))}
            </Tabs>
          </div>
        )}

        {files.length === 0 && (
          <Card className="elegant-card p-12 text-center">
            <p className="text-muted-foreground">
              No hay archivos cargados. Comienza arrastrando archivos arriba.
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}
