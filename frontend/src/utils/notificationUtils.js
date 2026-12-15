const parseTime = (time) => {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time || '');
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
};

export const isWithinQuietHours = (quietHours = {}, date = new Date()) => {
  if (!quietHours.enabled) return false;

  const start = parseTime(quietHours.start);
  const end = parseTime(quietHours.end);
  if (start === null || end === null) return false;

  const current = date.getHours() * 60 + date.getMinutes();
  if (start === end) return true;
  return start < end ? current >= start && current < end : current >= start || current < end;
};

export const shouldPlayMessageSound = ({
  isFromMe,
  isMuted,
  isMentioned,
  preferences = {},
  now,
}) => {
  if (isFromMe || isMuted) return false;
  if (isWithinQuietHours(preferences.quietHours, now)) return false;

  return (
    preferences.enabled !== false ||
    (isMentioned && preferences.mentionsEnabled !== false)
  );
};

export const shouldNotifyForMessage = ({ isCurrentChat, ...options }) =>
  !isCurrentChat && shouldPlayMessageSound(options);
