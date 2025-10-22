'use client';

import { useState } from 'react';
import { IKContext, IKUpload } from 'imagekitio-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Upload } from 'lucide-react';

interface ImagekitUploaderProps {
  onUploadSuccess: (url: string) => void;
}

export function ImagekitUploader({ onUploadSuccess }: ImagekitUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const { toast } = useToast();

  const urlEndpoint = process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT;
  const publicKey = process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY;
  
  const authenticator = async () => {
      try {
        const response = await fetch('/api/imagekit/auth');
        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`Gagal mendapatkan parameter autentikasi: ${errorText}`);
        }
        return await response.json();
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Terjadi kesalahan tidak dikenal saat otentikasi.';
        throw new Error(message);
      }
  };

  if (!urlEndpoint || !publicKey) {
    return (
      <div className="p-3 border rounded-lg bg-destructive/10 text-destructive text-sm">
        Konfigurasi ImageKit tidak ditemukan. Silakan periksa variabel lingkungan.
      </div>
    );
  }

  const onUploadStart = () => {
    setIsUploading(true);
    setUploadProgress(0);
  };

  const onUploadProgress = (progress: { loaded: number; total: number }) => {
    setUploadProgress(Math.round((progress.loaded / progress.total) * 100));
  };
  
  const onError = (err: any) => {
    setIsUploading(false);
    console.error('ImageKit upload error:', err);
    toast({
      variant: 'destructive',
      title: 'Unggah Gagal',
      description: err.message || 'Terjadi kesalahan saat mengunggah gambar. Silakan periksa konsol untuk detailnya.',
    });
  };

  const onSuccess = (res: any) => {
    setIsUploading(false);
    toast({
      title: 'Unggah Berhasil!',
      description: 'Gambar Anda telah berhasil diunggah.',
    });
    onUploadSuccess(res.url);
  };
  
  return (
    <div className="space-y-3 p-3 border rounded-lg bg-secondary/50">
        <Label>Manajemen Gambar</Label>
        <IKContext
          publicKey={publicKey}
          urlEndpoint={urlEndpoint}
          authenticator={authenticator}
        >
          <div className="w-full">
            <Button asChild variant="default" disabled={isUploading} className="w-full cursor-pointer">
              <label>
                  {isUploading ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                      <Upload className="mr-2 h-4 w-4" />
                  )}
                  {isUploading ? `Mengunggah... ${uploadProgress}%` : `Pilih atau Jatuhkan Gambar`}
                  <IKUpload
                      style={{ display: 'none' }}
                      fileName="unnamed.jpg"
                      useUniqueFileName={true}
                      onUploadStart={onUploadStart}
                      onUploadProgress={onUploadProgress}
                      onError={onError}
                      onSuccess={onSuccess}
                      disabled={isUploading}
                  />
              </label>
            </Button>
          </div>
        </IKContext>
        {isUploading && <Progress value={uploadProgress} className="h-2" />}
    </div>
  );
}
