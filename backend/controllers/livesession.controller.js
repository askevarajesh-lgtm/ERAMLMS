const LiveSession = require('../models/LiveSession');

exports.createSession = async (req, res) => {
  try {
    const { role, userId, fullName } = req.user;
    if (role !== 'admin' && role !== 'teacher' && role !== 'instructor') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { title, description, meetingLink, scheduledAt, duration, targetSector } = req.body;
    
    if (!title || !description || !meetingLink || !scheduledAt) {
      return res.status(400).json({ message: 'Please fill all required fields' });
    }

    const session = new LiveSession({
      title,
      description,
      meetingLink,
      scheduledAt: new Date(scheduledAt),
      duration: Number(duration) || 60,
      hostName: fullName,
      hostId: userId,
      targetSector: targetSector || 'Global'
    });

    await session.save();
    res.status(201).json(session);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getSessions = async (req, res) => {
  try {
    const { sector, role } = req.user;
    let query = {};
    
    // Admins and Teachers can see all live sessions. Employees can only see Global + their matching sector sessions!
    if (role === 'employee' || role === 'student' || role === 'user') {
      query = {
        $or: [
          { targetSector: 'Global' },
          { targetSector: sector }
        ]
      };
    }

    // Sort by soonest upcoming meeting
    const sessions = await LiveSession.find(query).sort({ scheduledAt: 1 });
    res.status(200).json(sessions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteSession = async (req, res) => {
  try {
    const { role, userId } = req.user;
    const session = await LiveSession.findById(req.params.id);
    
    if (!session) return res.status(404).json({ message: 'Session not found' });
    
    // Safety check: if there is no hostId (e.g. legacy data), allow creator match on hostName or allow admins.
    const isHost = session.hostId && session.hostId.toString() === String(userId);
    const isHostNameMatch = session.hostName && session.hostName === req.user.fullName;
    
    if (role !== 'admin' && !isHost && !isHostNameMatch) {
      return res.status(403).json({ message: 'Access denied: You are not the host of this session' });
    }

    await LiveSession.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'Live session cancelled' });
  } catch (err) {
    console.error("Delete session error:", err);
    res.status(500).json({ error: err.message });
  }
};

exports.updateSession = async (req, res) => {
  try {
    const { role, userId } = req.user;
    const session = await LiveSession.findById(req.params.id);
    
    if (!session) return res.status(404).json({ message: 'Session not found' });
    
    const isHost = session.hostId && session.hostId.toString() === String(userId);
    const isHostNameMatch = session.hostName && session.hostName === req.user.fullName;
    
    if (role !== 'admin' && !isHost && !isHostNameMatch) {
      return res.status(403).json({ message: 'Access denied: You are not the host of this session' });
    }

    const { title, description, meetingLink, scheduledAt, duration, targetSector } = req.body;
    
    if (title) session.title = title;
    if (description) session.description = description;
    if (meetingLink) session.meetingLink = meetingLink;
    if (scheduledAt) session.scheduledAt = new Date(scheduledAt);
    if (duration) session.duration = Number(duration);
    if (targetSector) session.targetSector = targetSector;

    await session.save();
    res.status(200).json(session);
  } catch (err) {
    console.error("Update session error:", err);
    res.status(500).json({ error: err.message });
  }
};
