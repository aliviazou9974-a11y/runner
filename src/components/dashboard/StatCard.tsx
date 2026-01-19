// src/components/dashboard/StatCard.tsx
import React from "react";
import { View, Text } from "react-native";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
  variant?: "default" | "highlight" | "success" | "warning";
}

export default function StatCard({
  title,
  value,
  subtitle,
  icon,
  variant = "default",
}: StatCardProps) {
  const getVariantStyles = () => {
    switch (variant) {
      case "highlight":
        return "bg-primary";
      case "success":
        return "bg-success";
      case "warning":
        return "bg-warning";
      default:
        return "bg-surface";
    }
  };

  const getTextColor = () => {
    return variant === "default" ? "text-text" : "text-white";
  };

  const getSubtitleColor = () => {
    return variant === "default" ? "text-textSecondary" : "text-white/80";
  };

  return (
    <View
      className={`rounded-2xl p-4 shadow-sm ${getVariantStyles()}`}
      style={
        variant === "default"
          ? { shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } }
          : undefined
      }
    >
      {icon && <View className="mb-2">{icon}</View>}
      <Text className={`text-sm font-medium ${getSubtitleColor()}`}>
        {title}
      </Text>
      <Text className={`text-3xl font-bold mt-1 ${getTextColor()}`}>
        {value}
      </Text>
      {subtitle && (
        <Text className={`text-sm mt-1 ${getSubtitleColor()}`}>{subtitle}</Text>
      )}
    </View>
  );
}
