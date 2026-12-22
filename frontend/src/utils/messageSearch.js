export const messageMatchesSearch = (message, searchQuery) => {
  const query = searchQuery?.trim().toLowerCase();
  if (!query) return false;

  const searchableFields = [
    message?.text,
    message?.sender?.name,
    message?.sender?.username,
    ...(message?.attachments || []).map((attachment) => attachment?.name),
  ];

  return searchableFields.some(
    (field) => typeof field === 'string' && field.toLowerCase().includes(query)
  );
};
