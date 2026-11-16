/**
 * Compress an uploaded image File into a compact JPEG Data URL
 * suitable for Firestore document storage and fast mobile preview.
 */
export async function compressImageFile(
  file: File,
  maxDimension = 480,
  quality = 0.78
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('กรุณาเลือกไฟล์รูปภาพเท่านั้น (JPG, PNG, WebP)');
  }

  // Max raw input safeguard (20 MB)
  if (file.size > 20 * 1024 * 1024) {
    throw new Error('ขนาดไฟล์รูปภาพใหญ่เกินไป (กรุณาเลือกไฟล์ไม่เกิน 20 MB)');
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        URL.revokeObjectURL(objectUrl);

        let { width, height } = img;
        if (width <= 0 || height <= 0) {
          reject(new Error('ไม่สามารถอ่านขนาดรูปภาพได้'));
          return;
        }

        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('เบราว์เซอร์ไม่รองรับการประมวลผลรูปภาพ'));
          return;
        }

        // Fill white background in case PNG has transparency
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      } catch (err) {
        reject(err instanceof Error ? err : new Error('เกิดข้อผิดพลาดในการย่อรูปภาพ'));
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('ไม่สามารถโหลดไฟล์รูปภาพได้ กรุณาลองไฟล์อื่น'));
    };

    img.src = objectUrl;
  });
}
