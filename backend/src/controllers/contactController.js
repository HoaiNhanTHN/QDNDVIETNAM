const contactService = require('../services/contactService');

async function submitContact(req, res, next) {
  try {
    const result = await contactService.createContactRequest(req.body || {}, req);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  submitContact
};
