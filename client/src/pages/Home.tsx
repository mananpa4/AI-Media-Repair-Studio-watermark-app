import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Upload, Music, Film, Image as ImageIcon, Zap } from "lucide-react";
import { Link } from "wouter";
import { getLoginUrl } from "@/const";

export default function Home() {
  const { user, isAuthenticated } = useAuth();
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const features = [
    {
      icon: Music,
      title: "Audio Watermark Removal",
      description: "Elimina marcas de agua sonoras, voces de programas de TV y anuncios de tus archivos de audio",
    },
    {
      icon: ImageIcon,
      title: "Image Watermark Removal",
      description: "Detecta y elimina marcas de agua visuales de tus imágenes usando inpainting inteligente",
    },
    {
      icon: Film,
      title: "Video Watermark Removal",
      description: "Procesa videos frame por frame para eliminar marcas de agua manteniendo la calidad",
    },
    {
      icon: Zap,
      title: "Procesamiento Rápido",
      description: "Tecnología de procesamiento en tiempo real con indicadores de progreso en vivo",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-accent/5">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-md">
        <div className="container flex items-center justify-between py-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <Zap className="w-5 h-5 text-primary-foreground" />
            </div>
            <h1 className="text-xl font-bold gradient-text">Remove Watermark</h1>
          </div>
          <nav className="flex items-center gap-4">
            {isAuthenticated ? (
              <>
                <Link href="/dashboard">
                  <Button variant="ghost">Dashboard</Button>
                </Link>
                <Link href="/history">
                  <Button variant="ghost">Historial</Button>
                </Link>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">{user?.name}</span>
                  <Link href="/profile">
                    <Button variant="outline" size="sm">
                      Perfil
                    </Button>
                  </Link>
                </div>
              </>
            ) : (
              <a href={getLoginUrl()}>
                <Button>Iniciar Sesión</Button>
              </a>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container py-20 md:py-32">
        <div className="max-w-3xl mx-auto text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold mb-6 text-foreground">
            Elimina Marcas de Agua de tus Archivos
          </h2>
          <p className="text-lg text-muted-foreground mb-8">
            Herramienta profesional para eliminar marcas de agua de audio, video e imágenes
            con tecnología de procesamiento avanzada. Mantén la máxima calidad en tus archivos.
          </p>
        </div>

        {/* Upload Area */}
        {isAuthenticated ? (
          <Link href="/processor">
            <div
              className={`elegant-card p-12 text-center cursor-pointer border-2 border-dashed transition-all ${
                dragActive
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/50"
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
            >
              <Upload className="w-16 h-16 mx-auto mb-4 text-primary" />
              <h3 className="text-2xl font-semibold mb-2">Sube tus archivos</h3>
              <p className="text-muted-foreground mb-4">
                Arrastra y suelta archivos de audio, video o imagen aquí
              </p>
              <Button size="lg" className="gap-2">
                <Upload className="w-4 h-4" />
                Seleccionar archivo
              </Button>
            </div>
          </Link>
        ) : (
          <div className="elegant-card p-12 text-center">
            <Upload className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-2xl font-semibold mb-2">Comienza a procesar</h3>
            <p className="text-muted-foreground mb-6">
              Inicia sesión para comenzar a eliminar marcas de agua de tus archivos
            </p>
            <a href={getLoginUrl()}>
              <Button size="lg">Iniciar Sesión</Button>
            </a>
          </div>
        )}
      </section>

      {/* Features Section */}
      <section className="container py-20">
        <h3 className="text-3xl font-bold text-center mb-12">Características Principales</h3>
        <div className="grid md:grid-cols-2 gap-8">
          {features.map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <Card key={idx} className="elegant-card p-6">
                <div className="flex gap-4">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-12 w-12 rounded-lg bg-primary/10">
                      <Icon className="h-6 w-6 text-primary" />
                    </div>
                  </div>
                  <div>
                    <h4 className="text-lg font-semibold mb-2">{feature.title}</h4>
                    <p className="text-muted-foreground">{feature.description}</p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* CTA Section */}
      <section className="container py-20">
        <div className="elegant-card p-12 text-center bg-gradient-to-r from-primary/10 to-accent/10">
          <h3 className="text-3xl font-bold mb-4">¿Listo para comenzar?</h3>
          <p className="text-muted-foreground mb-8 max-w-2xl mx-auto">
            Procesa tus archivos multimedia ahora mismo y elimina marcas de agua con calidad profesional
          </p>
          {isAuthenticated ? (
            <Link href="/processor">
              <Button size="lg" className="gap-2">
                <Upload className="w-4 h-4" />
                Ir al procesador
              </Button>
            </Link>
          ) : (
            <a href={getLoginUrl()}>
              <Button size="lg">Iniciar Sesión Gratis</Button>
            </a>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/50 bg-background/50 py-8">
        <div className="container text-center text-sm text-muted-foreground">
          <p>&copy; 2026 Remove Watermark. Todos los derechos reservados.</p>
        </div>
      </footer>
    </div>
  );
}
