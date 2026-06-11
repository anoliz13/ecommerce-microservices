import { Router, Request, Response, NextFunction } from 'express';
import * as controller from '../controllers/users.controller';
import { authenticate, requireRole } from '../middleware/auth';
import { upload } from '../middleware/upload';
import { z } from 'zod';
import { validate } from '@ecommerce/shared-utils';

const router = Router();

const addressSchema = z.object({
    label: z.string().optional(),
    street: z.string().min(1),
    city: z.string().min(1),
    state: z.string().optional(),
    postalCode: z.string().min(1),
    country: z.string().optional(),
    isDefault: z.boolean().optional(),
});

router.get('/profile', authenticate, controller.getProfile);
router.put('/profile', authenticate, controller.updateProfile);
router.post('/avatar', authenticate, upload.single('avatar'), controller.uploadAvatar);

router.post('/addresses', authenticate, validate(addressSchema), controller.addAddress);
router.put('/addresses/:id', authenticate, controller.updateAddress);
router.delete('/addresses/:id', authenticate, controller.deleteAddress);

router.get('/', authenticate, requireRole('admin'), controller.listUsers);

export default router;
