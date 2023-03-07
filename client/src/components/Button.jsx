import React, { forwardRef } from 'react'
import { cls } from '../utils/utils'

const classes = {
    base: 'focus:outline-none transition ease-in-out duration-300 m-1 shadow-sm',
    disabled: 'opacity-50 cursor-not-allowed',
    pill: 'rounded-full',
    size: {
        small: 'px-2 py-1 text-sm',
        smallResponsive: 'px-1 py-1 md:px-2 md:py-1 text-sm',
        normal: 'px-4 py-2',
        large: 'px-8 py-3 text-lg'
    },
    variant: {
        primary: 'bg-blue-500 hover:bg-blue-600 focus:ring-4 focus:ring-blue-500 focus:ring-opacity-50 text-white shadow-md',
        secondary: 'bg-gray-200 hover:bg-blue-500 focus:ring-4 focus:ring-blue-500 focus:ring-opacity-50 text-gray-900 hover:text-white',
        danger: 'bg-red-500 hover:bg-red-800 focus:ring-2 focus:ring-red-500 focus:ring-opacity-50 text-white',
        cta: 'bg-gradient-to-r hover:bg-gradient-to-l from-indigo-600 to-sky-400 text-white py-2 px-6 rounded md:ml-8 hover:bg-indigo-400 duration-500',
        transparent: 'inline-flex items-center text-sm font-medium bg-transparent border rounded-l-lg text-white focus:z-10 focus:ring-4 focus:ring-white focus:text-white hover:bg-indigo-700 hover:border-indigo-300'
    }
}

const Button = forwardRef(
    (
        {
            children,
            type = 'button',
            className,
            variant = 'primary',
            size = 'normal',
            pill,
            disabled = false,
            shouldRender,
            ...props
        }, ref
    ) => (
        <button
            ref={ref}
            disabled={disabled}
            type={type}
            className={cls(`
                ${classes.base}
                ${classes.size[size]}
                ${classes.variant[variant]}
                ${pill && classes.pill}
                ${disabled && classes.disabled}
                ${className}
            `)}
            {...props}
        >
            {children}
        </button>
    ));

export default Button