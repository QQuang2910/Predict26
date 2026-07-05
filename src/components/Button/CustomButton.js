import React from 'react';
import { TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import AppText from '../Typography/AppText';
import { COLORS, SIZES } from '../../constants/theme';

const CustomButton = ({ 
  title, 
  onPress, 
  variant = 'primary', 
  loading = false, 
  disabled = false,
  style 
}) => {
  const isOutline = variant === 'outline';
  
  const backgroundColor = isOutline ? 'transparent' : COLORS[variant] || COLORS.primary;
  const borderColor = isOutline ? (COLORS[variant] || COLORS.primary) : 'transparent';
  const textColor = isOutline ? (COLORS[variant] || COLORS.primary) : COLORS.surface;

  return (
    <TouchableOpacity
      style={[
        styles.button,
        { backgroundColor, borderColor, borderWidth: isOutline ? 1 : 0 },
        (disabled || loading) && styles.disabled,
        style
      ]}
      onPress={onPress}
      disabled={disabled || loading}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <AppText 
          variant="body1" 
          color={textColor} 
          style={styles.text}
        >
          {title}
        </AppText>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    paddingVertical: SIZES.padding,
    paddingHorizontal: SIZES.padding * 1.5,
    borderRadius: SIZES.radius,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  text: {
    fontWeight: 'bold',
  },
  disabled: {
    opacity: 0.6,
  }
});

export default CustomButton;
