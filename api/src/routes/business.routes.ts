import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import * as business from '../controllers/businessController';
import { requireAuth, requireRole } from '../middleware/requireAuth';
import { validate } from '../middleware/validate';
import { businessUpdateSchema } from '../schemas';

export const businessRouter = Router();
businessRouter.use(requireAuth);

/** Logo upload: PNG/JPEG only, 1 MB, content-type checked, stored under a
 * random filename (never the user-supplied name). */
const logoUpload = multer({
  storage: multer.diskStorage({
    destination: path.join(process.cwd(), 'uploads'),
    filename: (_req, file, cb) => {
      const ext = file.mimetype === 'image/png' ? '.png' : '.jpg';
      cb(null, `${crypto.randomBytes(16).toString('hex')}${ext}`);
    },
  }),
  limits: { fileSize: 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== 'image/png' && file.mimetype !== 'image/jpeg') {
      cb(new Error('Only PNG or JPEG logos are allowed'));
      return;
    }
    cb(null, true);
  },
});

businessRouter.get('/', business.getBusiness);
businessRouter.put('/', requireRole('owner'), validate({ body: businessUpdateSchema }), business.updateBusiness);
businessRouter.post('/logo', requireRole('owner'), logoUpload.single('logo'), business.saveLogoPath);
