import { Router } from 'express';
import * as products from '../controllers/productsController';
import { requireAuth } from '../middleware/requireAuth';
import { validate } from '../middleware/validate';
import { idParams, paginationQuery, productCreateSchema, productUpdateSchema } from '../schemas';

export const productsRouter = Router();
productsRouter.use(requireAuth);

productsRouter.get('/', validate({ query: paginationQuery }), products.listProducts);
productsRouter.post('/', validate({ body: productCreateSchema }), products.createProduct);
productsRouter.get('/:id', validate({ params: idParams }), products.getProduct);
productsRouter.put('/:id', validate({ params: idParams, body: productUpdateSchema }), products.updateProduct);
productsRouter.delete('/:id', validate({ params: idParams }), products.deleteProduct);
