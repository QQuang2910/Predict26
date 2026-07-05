import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Animated, TouchableOpacity, ScrollView, Dimensions, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BlurView } from 'expo-blur';
import { FontAwesome5 } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import AppText from '../../../components/Typography/AppText';
import CustomInput from '../../../components/Input/CustomInput';
import CustomButton from '../../../components/Button/CustomButton';
import { COLORS, SIZES } from '../../../constants/theme';
import { registerUser } from '../../../api/authService';
import { useAuth } from '../../../context/AuthContext';

const { width } = Dimensions.get('window');

const RegisterScreen = () => {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const { updateAuthState } = useAuth();
  const [errors, setErrors] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [apiError, setApiError] = useState('');

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const validate = () => {
    let valid = true;
    let newErrors = { name: '', email: '', password: '', confirmPassword: '' };

    if (!name) {
      newErrors.name = 'Username is required';
      valid = false;
    }

    if (!email) {
      newErrors.email = 'Email is required';
      valid = false;
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = 'Email is invalid';
      valid = false;
    }

    if (!password) {
      newErrors.password = 'Password is required';
      valid = false;
    } else if (password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
      valid = false;
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Confirm password is required';
      valid = false;
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
      valid = false;
    }

    setErrors(newErrors);
    return valid;
  };

  const handleRegister = async () => {
    setApiError('');
    if (!validate()) return;

    setIsLoading(true);
    const { user, error } = await registerUser(email, password, name);
    setIsLoading(false);

    if (error) {
      setApiError(error);
    } else {
      await updateAuthState();
      setIsSuccess(true);
      setTimeout(() => {
        setIsSuccess(false);
        router.replace('/(auth)/login');
      }, 1500);
    }
  };

  const handleGuestLogin = async () => {
    try {
      await AsyncStorage.setItem('user', JSON.stringify({ email: 'Guest', isGuest: true }));
      await updateAuthState();
      router.replace('/(tabs)');
    } catch (error) {
      console.error(error);
    }
  };

  const renderTitle = () => (
    <View style={styles.headerContainer}>
      <AppText variant="h1" color={COLORS.primary} style={styles.title}>
        Join Predict26
      </AppText>
      <AppText variant="body2" color={COLORS.textSecondary} style={styles.subtitle}>
        Create an account to start predicting.
      </AppText>
    </View>
  );

  const renderForm = () => (
    <BlurView intensity={20} tint="dark" style={styles.glassPanel}>
      <View style={styles.formContainer}>
        {apiError ? (
          <View style={styles.errorBox}>
            <FontAwesome5 name="exclamation-circle" size={18} color="#ef4444" />
            <AppText variant="body2" color="#ef4444" style={{ marginLeft: 8, flex: 1 }}>
              {apiError}
            </AppText>
          </View>
        ) : null}

        <CustomInput
          label="Username"
          placeholder="your_username"
          autoCapitalize="none"
          value={name}
          onChangeText={(text) => { setName(text); setErrors(prev => ({...prev, name: ''})); setApiError(''); }}
          error={errors.name}
        />

        <CustomInput
          label="Email Address"
          placeholder="name@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={(text) => { setEmail(text); setErrors(prev => ({...prev, email: ''})); setApiError(''); }}
          error={errors.email}
        />
        
        <CustomInput
          label="Password"
          placeholder="••••••••"
          secureTextEntry
          value={password}
          onChangeText={(text) => { setPassword(text); setErrors(prev => ({...prev, password: ''})); setApiError(''); }}
          error={errors.password}
        />

        <CustomInput
          label="Confirm Password"
          placeholder="••••••••"
          secureTextEntry
          value={confirmPassword}
          onChangeText={(text) => { setConfirmPassword(text); setErrors(prev => ({...prev, confirmPassword: ''})); setApiError(''); }}
          error={errors.confirmPassword}
        />

        <CustomButton
          title={isSuccess ? "Registered!" : "Register"}
          onPress={handleRegister}
          loading={isLoading}
          variant={isSuccess ? "secondary" : "primary"}
          style={styles.registerButton}
        />

        <View style={styles.dividerContainer}>
          <View style={styles.divider} />
          <AppText variant="caption" color={COLORS.textSecondary} style={styles.dividerText}>
            OR
          </AppText>
          <View style={styles.divider} />
        </View>

        <View style={styles.socialContainer}>
          <TouchableOpacity style={styles.socialButton}>
            <FontAwesome5 name="google" size={18} color={COLORS.text} style={styles.socialIcon} />
            <AppText variant="body2" style={styles.socialButtonText}>Google</AppText>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.socialButton}>
            <FontAwesome5 name="apple" size={20} color={COLORS.text} style={styles.socialIcon} />
            <AppText variant="body2" style={styles.socialButtonText}>Apple</AppText>
          </TouchableOpacity>
        </View>
      </View>
    </BlurView>
  );

  const renderFooter = () => (
    <View style={styles.footerContainer}>
      <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
        <AppText variant="body2" color={COLORS.textSecondary}>
          Already have an account?{' '}
        </AppText>
        <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
          <AppText variant="body2" color={COLORS.secondary} style={{ fontWeight: 'bold' }}>
            Login Now
          </AppText>
        </TouchableOpacity>
      </View>
      <TouchableOpacity onPress={handleGuestLogin} style={{ marginTop: 20 }}>
        <AppText variant="body2" color={COLORS.textSecondary} style={{ textDecorationLine: 'underline' }}>
          Skip and continue as Guest
        </AppText>
      </TouchableOpacity>
    </View>
  );

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.backgroundEffect} />
      
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Animated.View style={{
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }]
        }}>
          {renderTitle()}
          {renderForm()}
          {renderFooter()}
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  backgroundEffect: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.4,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: SIZES.padding * 1.5,
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: SIZES.padding * 2,
  },
  title: {
    letterSpacing: -1,
    marginBottom: 8,
  },
  subtitle: {
    textAlign: 'center',
  },
  glassPanel: {
    borderRadius: SIZES.radius * 1.5,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(51, 65, 85, 0.5)',
    backgroundColor: 'rgba(30, 41, 59, 0.6)',
  },
  formContainer: {
    padding: SIZES.padding * 1.5,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    padding: 12,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    marginBottom: SIZES.padding,
  },
  registerButton: {
    marginTop: SIZES.padding,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: SIZES.padding * 1.5,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border,
  },
  dividerText: {
    marginHorizontal: SIZES.padding,
    letterSpacing: 1,
  },
  socialContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  socialButton: {
    flex: 1,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: SIZES.radius,
    marginHorizontal: 4,
  },
  socialIcon: {
    marginRight: 8,
  },
  socialButtonText: {
    fontWeight: '600',
  },
  footerContainer: {
    marginTop: SIZES.padding * 2,
    alignItems: 'center',
  }
});

export default RegisterScreen;
