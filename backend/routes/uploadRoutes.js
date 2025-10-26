/**
 * Upload Routes
 * Handles file uploads to cloud storage
 */
const express = require('express');
const multer = require('multer');
const { body, validationResult } = require('express-validator');
const { authenticateToken, requireRole } = require('../middleware/authMiddleware');
const { uploadToCloudinary, deleteFromCloudinary } = require('../utils/cloudinary');
const router = express.Router();

// Configure multer for memory storage
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB limit
  },
  fileFilter: (req, file, cb) => {
    // Check file types
    const allowedTypes = {
      'image/jpeg': true,
      'image/png': true,
      'image/gif': true,
      'application/pdf': true,
      'video/mp4': true,
      'video/quicktime': true,
      'video/x-msvideo': true
    };

    if (allowedTypes[file.mimetype]) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only images, PDFs, and videos are allowed.'), false);
    }
  }
});

// @route   POST /api/upload/document
// @desc    Upload document (ID proof, income proof)
// @access  Private
router.post('/document', [
  authenticateToken,
  upload.single('file'),
  body('type')
    .isIn(['governmentId', 'incomeProof'])
    .withMessage('Document type must be governmentId or incomeProof')
], async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    const { type } = req.body;
    const userId = req.user._id;

    // Upload to Cloudinary
    const result = await uploadToCloudinary(req.file.buffer, {
      folder: `charity-platform/documents/${userId}`,
      resource_type: 'auto',
      public_id: `${type}_${Date.now()}`,
      tags: ['document', type, userId.toString()]
    });

    res.json({
      success: true,
      message: 'Document uploaded successfully',
      fileId: result.public_id,
      url: result.secure_url,
      secureUrl: result.secure_url,
      fileName: req.file.originalname,
      size: req.file.size,
      type: req.file.mimetype,
      category: 'document',
      documentType: type,
      uploadedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error('Document upload error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload document',
      error: error.message
    });
  }
});

// @route   POST /api/upload/video
// @desc    Upload verification video
// @access  Private
router.post('/video', [
  authenticateToken,
  upload.single('file')
], async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No video file uploaded'
      });
    }

    // Check if file is a video
    if (!req.file.mimetype.startsWith('video/')) {
      return res.status(400).json({
        success: false,
        message: 'File must be a video'
      });
    }

    const userId = req.user._id;

    // Upload to Cloudinary
    const result = await uploadToCloudinary(req.file.buffer, {
      folder: `charity-platform/videos/${userId}`,
      resource_type: 'video',
      public_id: `verification_${Date.now()}`,
      tags: ['verification', 'video', userId.toString()]
    });

    res.json({
      success: true,
      message: 'Video uploaded successfully',
      fileId: result.public_id,
      url: result.secure_url,
      secureUrl: result.secure_url,
      fileName: req.file.originalname,
      size: req.file.size,
      type: req.file.mimetype,
      category: 'video',
      uploadedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error('Video upload error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload video',
      error: error.message
    });
  }
});

// @route   POST /api/upload/image
// @desc    Upload image (profile picture, help request images)
// @access  Private
router.post('/image', [
  authenticateToken,
  upload.single('file'),
  body('category')
    .optional()
    .isIn(['profile', 'helpRequest', 'chat'])
    .withMessage('Category must be profile, helpRequest, or chat')
], async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image file uploaded'
      });
    }

    // Check if file is an image
    if (!req.file.mimetype.startsWith('image/')) {
      return res.status(400).json({
        success: false,
        message: 'File must be an image'
      });
    }

    const { category = 'general' } = req.body;
    const userId = req.user._id;

    // Upload to Cloudinary
    const result = await uploadToCloudinary(req.file.buffer, {
      folder: `charity-platform/images/${category}/${userId}`,
      resource_type: 'image',
      public_id: `${category}_${Date.now()}`,
      tags: ['image', category, userId.toString()],
      transformation: [
        { width: 1200, height: 1200, crop: 'limit' },
        { quality: 'auto' },
        { fetch_format: 'auto' }
      ]
    });

    res.json({
      success: true,
      message: 'Image uploaded successfully',
      fileId: result.public_id,
      url: result.secure_url,
      secureUrl: result.secure_url,
      fileName: req.file.originalname,
      size: req.file.size,
      type: req.file.mimetype,
      category: 'image',
      subCategory: category,
      uploadedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error('Image upload error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload image',
      error: error.message
    });
  }
});

// @route   DELETE /api/upload/:fileId
// @desc    Delete uploaded file
// @access  Private
router.delete('/:fileId', authenticateToken, async (req, res) => {
  try {
    const { fileId } = req.params;

    // Delete from Cloudinary
    await deleteFromCloudinary(fileId);

    res.json({
      success: true,
      message: 'File deleted successfully'
    });

  } catch (error) {
    console.error('File deletion error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete file',
      error: error.message
    });
  }
});

module.exports = router;