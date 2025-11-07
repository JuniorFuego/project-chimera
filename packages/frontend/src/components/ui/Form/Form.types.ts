import React from 'react';

export type InputVariant = 'default' | 'filled' | 'outlined' | 'cosmic';
export type InputSize = 'sm' | 'md' | 'lg';
export type InputType = 'text' | 'email' | 'password' | 'number' | 'tel' | 'url' | 'search';

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  /** Input visual variant */
  variant?: InputVariant;
  
  /** Input size */
  size?: InputSize;
  
  /** Input type */
  type?: InputType;
  
  /** Label text */
  label?: string;
  
  /** Helper text or error message */
  helperText?: string;
  
  /** Whether the input has an error */
  error?: boolean;
  
  /** Icon to display at the start of the input */
  startIcon?: React.ReactNode;
  
  /** Icon to display at the end of the input */
  endIcon?: React.ReactNode;
  
  /** Unique identifier for the input */
  id?: string;
  
  /** Additional CSS classes for the container */
  containerClassName?: string;
  
  /** Additional CSS classes for the input */
  className?: string;
}

export interface TextareaProps extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'size'> {
  /** Textarea visual variant */
  variant?: InputVariant;
  
  /** Textarea size */
  size?: InputSize;
  
  /** Label text */
  label?: string;
  
  /** Helper text or error message */
  helperText?: string;
  
  /** Whether the textarea has an error */
  error?: boolean;
  
  /** Number of visible rows */
  rows?: number;
  
  /** Whether to enable resize */
  resizable?: boolean;
  
  /** Additional CSS classes for the container */
  containerClassName?: string;
  
  /** Additional CSS classes for the textarea */
  className?: string;
}

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  /** Select visual variant */
  variant?: InputVariant;
  
  /** Select size */
  size?: InputSize;
  
  /** Label text */
  label?: string;
  
  /** Helper text or error message */
  helperText?: string;
  
  /** Whether the select has an error */
  error?: boolean;
  
  /** Placeholder text */
  placeholder?: string;
  
  /** Select options */
  options: SelectOption[];
  
  /** Additional CSS classes for the container */
  containerClassName?: string;
  
  /** Additional CSS classes for the select */
  className?: string;
}

export interface FormControlStyleProps {
  variant: InputVariant;
  size: InputSize;
  error: boolean;
  disabled: boolean;
  focused: boolean;
}