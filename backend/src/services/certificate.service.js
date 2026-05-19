import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import fs from 'fs';
import path from 'path';

export const generateCertificate = async (userData, courseData, certificateId) => {
  return new Promise(async (resolve, reject) => {
    try {
      const doc = new PDFDocument({
        layout: 'landscape',
        size: 'A4',
      });

      const fileName = `certificate_${certificateId}.pdf`;
      const filePath = path.join('src/uploads', fileName);
      const writeStream = fs.createWriteStream(filePath);

      doc.pipe(writeStream);

      // Certificate Background (Placeholder for design)
      doc.rect(0, 0, doc.page.width, doc.page.height).fill('#f0f0f0');
      doc.rect(20, 20, doc.page.width - 40, doc.page.height - 40).stroke('#d4af37');

      // Title
      doc.fillColor('#333')
        .fontSize(40)
        .text('CERTIFICATE OF COMPLETION', 0, 100, { align: 'center' });

      doc.fontSize(20)
        .text('This is to certify that', 0, 180, { align: 'center' });

      // Name
      doc.fontSize(35)
        .fillColor('#d4af37')
        .text(`${userData.first_name} ${userData.last_name}`, 0, 220, { align: 'center' });

      doc.fillColor('#333')
        .fontSize(20)
        .text('has successfully completed the course', 0, 280, { align: 'center' });

      // Course
      doc.fontSize(25)
        .text(courseData.title, 0, 320, { align: 'center' });

      doc.fontSize(15)
        .text(`Date: ${new Date().toLocaleDateString()}`, 0, 380, { align: 'center' });

      // QR Code for verification
      const qrData = `https://glpfyme.com/verify/${certificateId}`;
      const qrImage = await QRCode.toDataURL(qrData);
      doc.image(qrImage, doc.page.width / 2 - 50, 420, { width: 100 });

      doc.fontSize(10)
        .text(`Verify this certificate at: ${qrData}`, 0, 530, { align: 'center' });

      doc.end();

      writeStream.on('finish', () => {
        resolve({ fileName, filePath });
      });

      writeStream.on('error', (err) => {
        reject(err);
      });
    } catch (error) {
      reject(error);
    }
  });
};
