import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const isPhoto = file.mimetype.startsWith('image/');
    
    // Generate clean username folder name from email prefix or user ID
    let userFolder = 'guest';
    if (req.user) {
      const emailPrefix = req.user.email ? req.user.email.split('@')[0] : req.user.id;
      userFolder = emailPrefix.replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
    }
    
    const folder = isPhoto 
      ? `../public/users/${userFolder}/photos/` 
      : `../public/users/${userFolder}/reports/`;
    
    // Ensure the folder exists recursively
    fs.mkdirSync(folder, { recursive: true });
    
    cb(null, folder);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueSuffix);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPG, PNG, and PDF are allowed.'), false);
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB limit
});
