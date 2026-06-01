const Note = require('../models/Note');

function normalizeLocation(location) {
    if (!location || typeof location !== 'object') {
        return { latitude: null, longitude: null, label: '' };
    }

    const latitude = Number(location.latitude);
    const longitude = Number(location.longitude);

    return {
        latitude: Number.isFinite(latitude) ? latitude : null,
        longitude: Number.isFinite(longitude) ? longitude : null,
        label: typeof location.label === 'string' ? location.label : ''
    };
}

exports.createNote = async (req, res) => {
    try {
        const { title, content, tags, location } = req.body;
        const newNote = new Note({
            title,
            content,
            tags: Array.isArray(tags) ? tags : [],
            location: normalizeLocation(location),
            userId: req.userId
        });

        await newNote.save();
        res.status(201).json(newNote);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.getNotes = async (req, res) => {
    try {
        const notes = await Note.find({ userId: req.userId });
        res.json(notes);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.getNoteById = async (req, res) => {
    try {
        const note = await Note.findById(req.params.id);

        if (!note) {
            return res.status(404).json({ message: 'Note not found' });
        }

        if (note.userId.toString() !== req.userId) {
            return res.status(403).json({ message: 'Not authorized' });
        }

        res.json(note);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.updateNote = async (req, res) => {
    try {
        const { title, content, tags, location } = req.body;
        const note = await Note.findById(req.params.id);

        if (!note) {
            return res.status(404).json({ message: 'Note not found' });
        }

        if (note.userId.toString() !== req.userId) {
            return res.status(403).json({ message: 'Not authorized' });
        }

        note.title = title;
        note.content = content;
        note.tags = Array.isArray(tags) ? tags : [];
        note.location = normalizeLocation(location);
        note.updatedAt = Date.now();

        await note.save();
        res.json(note);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.deleteNote = async (req, res) => {
    try {
        const note = await Note.findById(req.params.id);

        if (!note) {
            return res.status(404).json({ message: 'Note not found' });
        }

        if (note.userId.toString() !== req.userId) {
            return res.status(403).json({ message: 'Not authorized' });
        }

        await Note.findByIdAndDelete(req.params.id);
        res.json({ message: 'Note deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};