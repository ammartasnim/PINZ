export const goBackSafe = (navigate) => {
  const idx = window.history.state?.idx;
  if (typeof idx === 'number' && idx > 0) {
    navigate(-1);
  } else {
    navigate('/home');
  }
};
