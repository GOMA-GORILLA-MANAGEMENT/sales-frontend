import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";
import { API_BASE_URL } from "../../config/api";
import { useTranslation } from "react-i18next";
import { currentLanguage } from "../../i18n";
import LanguageSwitcher from "../../components/LanguageSwitcher";

const ResetPassword = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);

  // Extract token from URL parameters (from email link) or location state (from forgot password flow)
  const resetTokenFromQuery =
    searchParams.get("token") || searchParams.get("resetToken");
  const resetToken = location.state?.resetToken || resetTokenFromQuery || "";
  const fromEmail = !!resetTokenFromQuery; // True if token came from email link

  const [formData, setFormData] = useState({
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!resetToken) {
      toast.error(t("Missing reset token. Please restart the reset process."));
      navigate("/auth/forgot-password");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      toast.error(t("Passwords do not match"));
      return;
    }

    if (formData.password.length < 8) {
      toast.error(t("Password must be at least 8 characters"));
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/auth/reset-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept-Language": currentLanguage(),
          },
          body: JSON.stringify({
            token: resetToken, // Use 'token' instead of 'resetToken' for backend compatibility
            newPassword: formData.password,
          }),
        }
      );

      if (response.ok) {
        toast.success(t("Password reset successfully!"));
        navigate("/auth/success");
      } else {
        let errorMessage = t("Failed to reset password");
        try {
          const error = await response.json();
          errorMessage = error.message || error.error || errorMessage;
        } catch (_) {
          const text = await response.text();
          if (text) errorMessage = text;
        }
        toast.error(errorMessage);
      }
    } catch (error) {
      console.error("Reset password error:", error);
      toast.error(t("Network error. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        {/* Back Button */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="h-5 w-5 mr-2" />
            {t("Back")}
          </button>
          <LanguageSwitcher />
        </div>

        {/* Header */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900">{t("Reset password")}</h2>
          <p className="mt-2 text-gray-600">{t("Enter your new password below")}</p>
        </div>

        {/* Form */}
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {/* New Password */}
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="new-password"
              className="appearance-none relative block w-full px-3 py-3 pr-10 border border-purple-300 placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-purple-500 focus:border-purple-500 sm:text-sm"
              placeholder={t("New password")}
              value={formData.password}
              onChange={handleInputChange}
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 pr-3 flex items-center"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? (
                <EyeOff className="h-5 w-5 text-gray-400" />
              ) : (
                <Eye className="h-5 w-5 text-gray-400" />
              )}
            </button>
          </div>

          {/* Confirm Password */}
          <div className="relative">
            <input
              id="confirmPassword"
              name="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              required
              autoComplete="new-password"
              className="appearance-none relative block w-full px-3 py-3 pr-10 border border-purple-300 placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-purple-500 focus:border-purple-500 sm:text-sm"
              placeholder={t("Confirm new password")}
              value={formData.confirmPassword}
              onChange={handleInputChange}
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 pr-3 flex items-center"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            >
              {showConfirmPassword ? (
                <EyeOff className="h-5 w-5 text-gray-400" />
              ) : (
                <Eye className="h-5 w-5 text-gray-400" />
              )}
            </button>
          </div>

          {/* Submit Button */}
          <div>
            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-purple-600 hover:bg-[#E65C00] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? t("Resetting password...") : t("Reset password")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ResetPassword;
