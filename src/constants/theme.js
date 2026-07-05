export const COLORS = {
  primary: '#FACC15', // Pitch Precision Yellow
  secondary: '#22C55E', // Pitch Precision Green
  tertiary: '#38BDF8', // Pitch Precision Blue
  neutral: '#0F172A', // Pitch Precision Neutral
  
  // App UI Colors based on the Dark Theme from the image
  background: '#0F172A', // Using Neutral as main background
  surface: '#1E293B', // Slightly lighter for cards/containers
  text: '#F8FAFC', // White/Light text for dark theme
  textSecondary: '#94A3B8', // Muted text
  error: '#EF4444', // Red for errors
  success: '#22C55E', // Green for success
  border: '#334155', // Subtle border for dark theme
};

export const SIZES = {
  h1: 32,
  h2: 24,
  h3: 20,
  body1: 16,
  body2: 14,
  caption: 12,
  radius: 12, // Default border radius for cards/buttons
  padding: 16, // Default padding
};

export const FONTS = {
  // Assuming we use system fonts for now, or load custom fonts later
  h1: { fontSize: SIZES.h1, fontWeight: 'bold' },
  h2: { fontSize: SIZES.h2, fontWeight: 'bold' },
  h3: { fontSize: SIZES.h3, fontWeight: 'bold' },
  body1: { fontSize: SIZES.body1, fontWeight: 'normal' },
  body2: { fontSize: SIZES.body2, fontWeight: 'normal' },
  caption: { fontSize: SIZES.caption, fontWeight: 'normal' },
};

export default { COLORS, SIZES, FONTS };
