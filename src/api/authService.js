import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth } from './firebaseConfig';

/**
 * Đăng nhập người dùng bằng email và password qua Firebase
 */
export const loginUser = async (email, password) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    // Lưu thông tin cơ bản
    const userData = {
      uid: user.uid,
      email: user.email,
      name: user.displayName || email.split('@')[0],
      isGuest: false
    };
    
    await AsyncStorage.setItem('user', JSON.stringify(userData));
    return { user: userData, error: null };
  } catch (error) {
    let errorMessage = "Đã xảy ra lỗi khi đăng nhập.";
    if (error.code === 'auth/invalid-credential' || error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
      errorMessage = "Email hoặc mật khẩu không chính xác.";
    } else if (error.code === 'auth/too-many-requests') {
      errorMessage = "Tài khoản tạm thời bị khóa do đăng nhập sai quá nhiều lần.";
    }
    return { user: null, error: errorMessage };
  }
};

/**
 * Đăng ký người dùng mới bằng email và password qua Firebase
 */
export const registerUser = async (email, password, name) => {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    const userData = {
      uid: user.uid,
      email: user.email,
      name: name || email.split('@')[0],
      isGuest: false
    };
    
    await AsyncStorage.setItem('user', JSON.stringify(userData));
    return { user: userData, error: null };
  } catch (error) {
    let errorMessage = "Đã xảy ra lỗi khi đăng ký.";
    if (error.code === 'auth/email-already-in-use') {
      errorMessage = "Email này đã được sử dụng.";
    } else if (error.code === 'auth/weak-password') {
      errorMessage = "Mật khẩu quá yếu (cần ít nhất 6 ký tự).";
    }
    return { user: null, error: errorMessage };
  }
};

/**
 * Đăng xuất người dùng
 */
export const logoutUser = async () => {
  try {
    await signOut(auth);
    await AsyncStorage.removeItem('user');
    return { success: true, error: null };
  } catch (error) {
    console.error("Logout Error:", error);
    return { success: false, error: "Đã xảy ra lỗi khi đăng xuất." };
  }
};
