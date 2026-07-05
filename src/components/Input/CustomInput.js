import React, { useState, useRef } from 'react';
import { View, TextInput, StyleSheet, Animated } from 'react-native';
import AppText from '../Typography/AppText';
import { COLORS, SIZES } from '../../constants/theme';

const CustomInput = ({
  label,
  placeholder,
  value,
  onChangeText,
  secureTextEntry,
  rightComponent,
  error,
  ...rest
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const glowAnim = useRef(new Animated.Value(0)).current;

  const handleFocus = () => {
    setIsFocused(true);
    Animated.timing(glowAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: false, // color/shadow animation doesn't support native driver well
    }).start();
  };

  const handleBlur = () => {
    setIsFocused(false);
    Animated.timing(glowAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: false,
    }).start();
  };

  const borderColor = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [error ? '#ef4444' : COLORS.border, error ? '#ef4444' : COLORS.primary]
  });

  const shadowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, error ? 0.2 : 0.4]
  });

  const shadowColor = error ? '#ef4444' : COLORS.primary;

  return (
    <View style={styles.container}>
      <View style={styles.labelContainer}>
        <AppText variant="caption" color={COLORS.textSecondary} style={styles.label}>
          {label}
        </AppText>
        {rightComponent}
      </View>
      
      <Animated.View style={[
        styles.inputContainer,
        {
          borderColor,
          shadowColor: shadowColor,
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity,
          shadowRadius: 8,
          elevation: isFocused ? 5 : 0, // Android shadow
        }
      ]}>
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor="rgba(148, 163, 184, 0.5)" // Slate 400 with opacity
          value={value}
          onChangeText={onChangeText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          secureTextEntry={secureTextEntry}
          {...rest}
        />
      </Animated.View>
      {error ? (
        <AppText variant="label" color="#ef4444" style={styles.errorText}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: SIZES.padding,
  },
  labelContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  label: {
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  inputContainer: {
    height: 56, // h-14 equivalent
    backgroundColor: 'rgba(0, 0, 0, 0.2)', // Very dark inset feel
    borderWidth: 1,
    borderRadius: SIZES.radius,
  },
  input: {
    flex: 1,
    paddingHorizontal: SIZES.padding,
    color: COLORS.text,
    fontSize: SIZES.body1,
  },
  errorText: {
    marginTop: 4,
    marginLeft: 4,
  }
});

export default CustomInput;
