const paths={
  switch:'M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4',
  settings:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M7 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  eye:'M2 12Q12 -3 22 12Q12 27 2 12ZM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  robot:'M12 3v4m-1-4h2M4 10q0-3 3-3h10q3 0 3 3v7q0 3-3 3H7q-3 0-3-3zM2 12v3m20-3v3M9 12v1m6-1v1m-5 3h4',
  rocket:'M7 13C9 7 15 2 22 2c0 7-5 13-11 15zM9 9H5l-3 5 5-1m8 2v4l-5 3 1-5M6 17q-3 0-3 4 4 0 4-3M14 8a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  chat:'M21 11c0 5-4 8-9 8q-2 0-4-.7L3 21l1.4-5.1A7.6 7.6 0 0 1 3 11c0-5 4-8 9-8s9 3 9 8ZM8 10h8m-8 4h5',
  gift:'M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8C1 8 6-4 12 8c6-12 11 0 0 0Z',
  send:'M22 2 2 10l8 4 4 8zM10 14 22 2',
};
export const symbol=name=>'<svg class="dc-symbol" aria-hidden="true" focusable="false" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
