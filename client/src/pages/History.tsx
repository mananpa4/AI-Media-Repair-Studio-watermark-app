import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Music, Film, Image as ImageIcon, Download, Trash2, Calendar } from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";

interface HistoryItem {
  id: string;
  name: string;
  type: "audio" | "video" | "image";
  status: "completed" | "processing" | "failed";
  createdAt: Date;
  fileSize: number;
  processingTime: number;
}

export default function History() {
  const { isAuthenticated } = useAuth();
  const [selectedTab, setSelectedTab] = useState("all");
  const [items, setItems] = useState<HistoryItem[]>([
    {
      id: "1",
      name: "conversation-clean.mp3",
      type: "audio",
      status: "completed",
      createdAt: new Date(Date.now() - 3600000),
      fileSize: 5242880,
      processingTime: 45,
    },
    {
      id: "2",
      name: "video-processed.mp4",
      type: "video",
      status: "completed",
      createdAt: new Date(Date.now() - 7200000),
      fileSize: 104857600,
      processingTime: 320,
    },
    {
      id: "3",
      name: "photo-edited.png",
      type: "image",
      status: "completed",
      createdAt: new Date(Date.now() - 10800000),
      fileSize: 2097152,
      processingTime: 12,
    },
  ]);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="elegant-card p-8 text-center max-w-md">
          <h2 className="text-2xl font-bold mb-4">Acceso Requerido</h2>
          <p className="text-muted-foreground mb-6">
            Debes iniciar sesión para ver tu historial
          </p>
          <Link href="/">
            <Button>Volver al inicio</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  };

  const formatDate = (date: Date): string => {
    return new Intl.DateTimeFormat("es-ES", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  };

  const getTypeIcon = (type: "audio" | "video" | "image") => {
    switch (type) {
      case "audio":
        return <Music className="w-5 h-5" />;
      case "video":
        return <Film className="w-5 h-5" />;
      case "image":
        return <ImageIcon className="w-5 h-5" />;
    }
  };

  const getTypeColor = (type: "audio" | "video" | "image") => {
    switch (type) {
      case "audio":
        return "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200";
      case "video":
        return "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-200";
      case "image":
        return "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200";
    }
  };

  const filteredItems =
    selectedTab === "all"
      ? items
      : items.filter((item) => item.type === selectedTab);

  const handleDelete = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
    toast.success("Archivo eliminado del historial");
  };

  const handleDownload = (item: HistoryItem) => {
    toast.success(`Descargando ${item.name}`);
  };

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
          <h1 className="text-3xl font-bold mb-2">Historial de Procesamiento</h1>
          <p className="text-muted-foreground">
            Visualiza y gestiona todos tus archivos procesados
          </p>
        </div>

        {/* Tabs */}
        <Tabs value={selectedTab} onValueChange={setSelectedTab} className="mb-8">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="all" className="gap-2">
              Todos ({items.length})
            </TabsTrigger>
            <TabsTrigger value="audio" className="gap-2">
              <Music className="w-4 h-4" />
              Audio ({items.filter((i) => i.type === "audio").length})
            </TabsTrigger>
            <TabsTrigger value="video" className="gap-2">
              <Film className="w-4 h-4" />
              Video ({items.filter((i) => i.type === "video").length})
            </TabsTrigger>
            <TabsTrigger value="image" className="gap-2">
              <ImageIcon className="w-4 h-4" />
              Imagen ({items.filter((i) => i.type === "image").length})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Items List */}
        {filteredItems.length > 0 ? (
          <div className="space-y-4">
            {filteredItems.map((item) => (
              <Card key={item.id} className="elegant-card p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 flex-1">
                    <div
                      className={`p-3 rounded-lg ${getTypeColor(item.type)}`}
                    >
                      {getTypeIcon(item.type)}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground mb-1">
                        {item.name}
                      </h3>
                      <div className="flex gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          {formatDate(item.createdAt)}
                        </div>
                        <div>{formatFileSize(item.fileSize)}</div>
                        <div>Procesamiento: {item.processingTime}s</div>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDownload(item)}
                      className="gap-2"
                    >
                      <Download className="w-4 h-4" />
                      Descargar
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDelete(item.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="elegant-card p-12 text-center">
            <p className="text-muted-foreground mb-6">
              No hay archivos en el historial
            </p>
            <Link href="/processor">
              <Button>Procesar archivo</Button>
            </Link>
          </Card>
        )}

        {/* Stats */}
        <div className="grid md:grid-cols-3 gap-6 mt-12">
          <Card className="elegant-card p-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-primary mb-2">
                {items.length}
              </div>
              <p className="text-muted-foreground">Archivos procesados</p>
            </div>
          </Card>
          <Card className="elegant-card p-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-primary mb-2">
                {formatFileSize(items.reduce((sum, i) => sum + i.fileSize, 0))}
              </div>
              <p className="text-muted-foreground">Espacio utilizado</p>
            </div>
          </Card>
          <Card className="elegant-card p-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-primary mb-2">
                {Math.round(
                  items.reduce((sum, i) => sum + i.processingTime, 0) / items.length
                )}
                s
              </div>
              <p className="text-muted-foreground">Tiempo promedio</p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
