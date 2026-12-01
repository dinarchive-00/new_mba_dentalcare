const express = require('express');
const createResourceController = require('../controllers/resourceController');

function createReadOnlyResourceRouter(service) {
  const router = express.Router();
  const controller = createResourceController(service);

  router.get('/', controller.list);
  router.get('/:id', controller.getById);

  return router;
}

module.exports = createReadOnlyResourceRouter;