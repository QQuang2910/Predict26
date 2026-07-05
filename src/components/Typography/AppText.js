import React from 'react';
import { Text, StyleSheet } from 'react-native';
import { COLORS, FONTS } from '../../constants/theme';

const AppText = ({ 
  children, 
  style, 
  variant = 'body1', 
  color = COLORS.text, 
  align = 'left',
  ...rest 
}) => {
  return (
    <Text 
      style={[
        styles.text,
        FONTS[variant],
        { color, textAlign: align },
        style
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
};

const styles = StyleSheet.create({
  text: {
    // any default text styles here
  }
});

export default AppText;
