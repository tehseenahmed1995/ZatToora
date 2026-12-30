import { Router } from 'express';
import * as customers from '../controllers/customersController';
import { requireAuth } from '../middleware/requireAuth';
import { validate } from '../middleware/validate';
import {
  customerCreateSchema,
  customerUpdateSchema,
  idParams,
  paginationQuery,
} from '../schemas';

export const customersRouter = Router();
customersRouter.use(requireAuth);

customersRouter.get('/', validate({ query: paginationQuery }), customers.listCustomers);
customersRouter.post('/', validate({ body: customerCreateSchema }), customers.createCustomer);
customersRouter.get('/:id', validate({ params: idParams }), customers.getCustomer);
customersRouter.put('/:id', validate({ params: idParams, body: customerUpdateSchema }), customers.updateCustomer);
customersRouter.delete('/:id', validate({ params: idParams }), customers.deleteCustomer);
