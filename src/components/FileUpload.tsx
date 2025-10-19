import { Upload } from 'lucide-react';
import { useRef } from 'react';
import { Button } from './ui/button';
import { Card } from './ui/card';

interface FileUploadProps {
  onFileUpload: (file: File) => void;
  accept?: string;
  disabled?: boolean;
}

export function FileUpload({ onFileUpload, accept = '.json', disabled = false }: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileUpload(file);
    }
  };

  return (
    <Card className="p-8 border-2 border-dashed">
      <div className="flex flex-col items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
          <Upload className="w-8 h-8 text-primary" />
        </div>
        <div className="text-center">
          <h3>Upload Match JSON</h3>
          <p className="text-muted-foreground mt-1">
            Select a match JSON file to generate team predictions
          </p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          onChange={handleFileChange}
          className="hidden"
          disabled={disabled}
        />
        <Button
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
          size="lg"
        >
          Choose File
        </Button>
      </div>
    </Card>
  );
}
