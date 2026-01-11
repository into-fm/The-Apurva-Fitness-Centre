import React, { useState, useRef, useEffect } from 'react';
import { Button } from './Button';
import { X, ZoomIn, ZoomOut, Check } from 'lucide-react';

interface ImageCropperProps {
  file: File;
  onCrop: (croppedImageUrl: string) => void;
  onCancel: () => void;
  aspectRatio?: number; // width / height
}

export const ImageCropper: React.FC<ImageCropperProps> = ({ file, onCrop, onCancel, aspectRatio = 1 }) => {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  // Load file
  useEffect(() => {
    const reader = new FileReader();
    reader.onload = () => {
      setImageSrc(reader.result as string);
    };
    reader.readAsDataURL(file);
  }, [file]);

  // --- Mouse Events ---
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      e.preventDefault();
      setPosition({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // --- Touch Events (Mobile) ---
  const handleTouchStart = (e: React.TouchEvent) => {
    setIsDragging(true);
    const touch = e.touches[0];
    setDragStart({ x: touch.clientX - position.x, y: touch.clientY - position.y });
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (isDragging) {
      // Prevent scrolling the page while cropping
      if (e.cancelable) e.preventDefault(); 
      const touch = e.touches[0];
      setPosition({
        x: touch.clientX - dragStart.x,
        y: touch.clientY - dragStart.y
      });
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  const handleCrop = () => {
    if (!imageRef.current || !containerRef.current) return;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Define output size (e.g., 500px wide)
    const outputWidth = 500;
    const outputHeight = outputWidth / aspectRatio;

    canvas.width = outputWidth;
    canvas.height = outputHeight;

    // 1. Fill background (black)
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, outputWidth, outputHeight);

    // 2. Calculate scaling factor between visible container and output canvas
    const containerRect = containerRef.current.getBoundingClientRect();
    const ratio = outputWidth / containerRect.width;

    // 3. Apply transformations
    ctx.translate(outputWidth / 2, outputHeight / 2);
    ctx.scale(scale * ratio, scale * ratio);
    ctx.translate(position.x / scale, position.y / scale); 
    
    // 4. Draw Image centered
    ctx.drawImage(
      imageRef.current, 
      -imageRef.current.naturalWidth / 2, 
      -imageRef.current.naturalHeight / 2
    );

    onCrop(canvas.toDataURL('image/jpeg', 0.9));
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/90 flex flex-col items-center justify-center p-4">
      <div className="bg-[#1c1c1c] p-6 rounded-xl w-full max-w-lg border border-[#333]">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-serif text-[#c5a880]">Adjust Image</h3>
          <button onClick={onCancel} className="text-gray-400 hover:text-white"><X /></button>
        </div>

        {/* Viewport Area */}
        <div className="flex justify-center mb-6">
          <div 
            ref={containerRef}
            className="relative overflow-hidden bg-black border-2 border-[#c5a880] cursor-move touch-none"
            style={{ 
              width: '100%', 
              maxWidth: '300px',
              aspectRatio: `${aspectRatio} / 1`
            }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            {imageSrc && (
              <img 
                ref={imageRef}
                src={imageSrc}
                alt="Crop preview"
                draggable={false}
                style={{
                  transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
                  transformOrigin: 'center',
                  cursor: isDragging ? 'grabbing' : 'grab',
                  maxWidth: 'none' // Allow image to overflow
                }}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 transition-transform duration-75 ease-linear"
              />
            )}
            
            {/* Grid Overlay */}
            <div className="absolute inset-0 pointer-events-none opacity-30">
                <div className="w-full h-1/3 border-b border-white"></div>
                <div className="w-full h-1/3 border-b border-white absolute top-1/3"></div>
                <div className="h-full w-1/3 border-r border-white absolute top-0 left-0"></div>
                <div className="h-full w-1/3 border-r border-white absolute top-0 left-1/3"></div>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="space-y-4">
          <div className="flex items-center gap-4">
             <ZoomOut size={20} className="text-gray-400" />
             <input 
               type="range" 
               min="0.5" 
               max="3" 
               step="0.1" 
               value={scale} 
               onChange={(e) => setScale(parseFloat(e.target.value))}
               className="w-full accent-[#c5a880]"
             />
             <ZoomIn size={20} className="text-gray-400" />
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={onCancel}>Cancel</Button>
            <Button onClick={handleCrop} className="bg-[#c5a880] text-black flex items-center gap-2">
              <Check size={18} /> Apply
            </Button>
          </div>
        </div>
        <p className="text-center text-xs text-gray-500 mt-4">Drag to pan • Use slider to zoom</p>
      </div>
    </div>
  );
};