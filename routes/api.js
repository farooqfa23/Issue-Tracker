'use strict';

const mongoose = require('mongoose');

mongoose.connect(process.env.DB);

const issueSchema = new mongoose.Schema({
  project:     { type: String, required: true },
  issue_title: { type: String, required: true },
  issue_text:  { type: String, required: true },
  created_by:  { type: String, required: true },
  assigned_to: { type: String, default: '' },
  status_text: { type: String, default: '' },
  open:        { type: Boolean, default: true },
  created_on:  { type: Date, default: Date.now },
  updated_on:  { type: Date, default: Date.now },
});

const Issue = mongoose.model('Issue', issueSchema);

module.exports = function (app) {

  app.route('/api/issues/:project')

    .get(async function (req, res) {
      try {
        const project = req.params.project;
        const filters = { project, ...req.query };

        // Convert open filter to boolean if present
        if (filters.open !== undefined) {
          filters.open = filters.open === 'true' || filters.open === true;
        }

        const issues = await Issue.find(filters).lean();
        return res.json(issues);
      } catch (err) {
        return res.status(500).json({ error: err.message });
      }
    })

    .post(async function (req, res) {
      try {
        const project = req.params.project;
        const { issue_title, issue_text, created_by, assigned_to, status_text } = req.body;

        if (!issue_title || !issue_text || !created_by) {
          return res.json({ error: 'required field(s) missing' });
        }

        const issue = new Issue({
          project,
          issue_title,
          issue_text,
          created_by,
          assigned_to: assigned_to || '',
          status_text: status_text || '',
          open:        true,
          created_on:  new Date(),
          updated_on:  new Date(),
        });

        const saved = await issue.save();

        return res.json({
          _id:         saved._id,
          issue_title: saved.issue_title,
          issue_text:  saved.issue_text,
          created_by:  saved.created_by,
          assigned_to: saved.assigned_to,
          status_text: saved.status_text,
          open:        saved.open,
          created_on:  saved.created_on,
          updated_on:  saved.updated_on,
        });
      } catch (err) {
        return res.status(500).json({ error: err.message });
      }
    })

    .put(async function (req, res) {
      try {
        const { _id, ...fields } = req.body;

        if (!_id) {
          return res.json({ error: 'missing _id' });
        }

        if (Object.keys(fields).length === 0) {
          return res.json({ error: 'no update field(s) sent', _id });
        }

        // Remove empty fields
        Object.keys(fields).forEach(key => {
          if (fields[key] === '') delete fields[key];
        });

        fields.updated_on = new Date();

        // Handle open field
        if (fields.open !== undefined) {
          fields.open = fields.open === 'true' || fields.open === true;
        }

        const updated = await Issue.findByIdAndUpdate(
          _id,
          { $set: fields },
          { new: true }
        );

        if (!updated) {
          return res.json({ error: 'could not update', _id });
        }

        return res.json({ result: 'successfully updated', _id });
      } catch (err) {
        return res.json({ error: 'could not update', _id: req.body._id });
      }
    })

    .delete(async function (req, res) {
      try {
        const { _id } = req.body;

        if (!_id) {
          return res.json({ error: 'missing _id' });
        }

        const deleted = await Issue.findByIdAndDelete(_id);

        if (!deleted) {
          return res.json({ error: 'could not delete', _id });
        }

        return res.json({ result: 'successfully deleted', _id });
      } catch (err) {
        return res.json({ error: 'could not delete', _id: req.body._id });
      }
    });

};