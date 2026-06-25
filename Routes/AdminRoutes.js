const express = require('express');
const {
  createAdmin,
  getAllAdmins,
  getAdminById,
  loginAdmin,
  updateAdmin,
  deleteAdmin,
} = require('../Controllers/AdminController');

const router = express.Router();

router.post('/login', loginAdmin);
router.get('/', getAllAdmins);
router.get('/:id', getAdminById);
router.post('/', createAdmin);
router.put('/:id', updateAdmin);
router.delete('/:id', deleteAdmin);

module.exports = router;
