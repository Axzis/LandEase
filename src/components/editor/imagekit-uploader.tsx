// src/components/editor/imagekit-uploader.tsx
'use client';

import { useState, useRef, useMemo } from 'react';
import ImageKit from 'imagekit-javascript';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Upload } from 'lucide-react';

interface ImagekitUploaderProps {
  onUploadSuccess: (url: string) => void;
}

export function ImagekitUploader({ onUploadSuccess }: ImagekitUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const imagekit = useMemo(() => {
    if (!process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT) {
      console.error("ImageKit URL endpoint is not configured.");
      return null;
    }
    return new ImageKit({
      urlEndpoint: process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT,
      sdkVersion: `react-1.0.0`,
    });
  }, []);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast({
        variant: 'destructive',
        title: 'Tidak ada file yang dipilih',
        description: 'Silakan pilih file gambar untuk diunggah.',
      });
      return;
    }
    if (!imagekit) {
        toast({
            variant: 'destructive',
            title: 'Konfigurasi Error',
            description: 'Klien ImageKit tidak diinisialisasi dengan benar.',
        });
        return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
        const authResponse = await fetch('/api/imagekit/auth');
        if (!authResponse.ok) {
            throw new Error('Gagal mendapatkan parameter autentikasi.');
        }
        const authenticationParameters = await authResponse.json();

        imagekit.upload(
            {
              file: selectedFile,
              fileName: selectedFile.name,
              ...authenticationParameters,
              useUniqueFileName: true,
              onUploadProgress: (progress) => {
                setUploadProgress(progress.loaded / progress.total * 100);
              },
            },
            (err, result) => {
              setIsUploading(false);
              if (err) {
                console.error('ImageKit upload error:', err);
                toast({
                  variant: 'destructive',
                  title: 'Unggah Gagal',
                  description: 'Terjadi kesalahan saat mengunggah gambar. Silakan periksa konsol untuk detailnya.',
                });
              } else if (result) {
                toast({
                  title: 'Unggah Berhasil!',
                  description: 'Gambar Anda telah berhasil diunggah.',
                });
                onUploadSuccess(result.url);
                setSelectedFile(null); // Clear selection after successful upload
                if(fileInputRef.current) {
                    fileInputRef.current.value = "";
                }
              }
            }
        );
    } catch (error) {
        setIsUploading(false);
        const message = error instanceof Error ? error.message : 'Terjadi kesalahan tidak dikenal.';
        console.error('Upload process error:', error);
        toast({
            variant: 'destructive',
            title: 'Proses Unggah Gagal',
            description: message,
        });
    }
  };
  
  return (
    <div className="space-y-3 p-3 border rounded-lg bg-secondary/50">
        <Label>Manajemen Gambar</Label>
        <Input 
            type="file" 
            accept="image/*" 
            onChange={handleFileChange}
            ref={fileInputRef}
            className="text-sm"
        />
        {selectedFile && (
            <>
                <Button 
                    onClick={handleUpload} 
                    disabled={isUploading} 
                    className="w-full"
                >
                    {isUploading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                        <Upload className="mr-2 h-4 w-4" />
                    )}
                    {isUploading ? `Mengunggah... ${Math.round(uploadProgress)}%` : `Unggah ${selectedFile.name}`}
                </Button>
                {isUploading && <Progress value={uploadProgress} className="h-2" />}
            </>
        )}
    </div>
  );
}
