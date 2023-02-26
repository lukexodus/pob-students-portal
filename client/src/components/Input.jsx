import React, {useReducer, useEffect, forwardRef} from "react";
import { cls } from '../utils/utils'

const classes = {
    base: 'focus:outline-none transition ease-in-out duration-300 rounded-md bg-gray-200 text-gray-900',
    disabled: 'opacity-50 cursor-not-allowed',
    pill: 'rounded-full',
    size: {
        small: 'px-2 py-1 text-sm',
        normal: 'px-4 py-2',
        large: 'px-8 py-3 text-lg'
    },
}

const inputReducer = (state, action) => {
    switch (action.type) {case 'CHANGE':
        return {...state, value: action.val};
        default: return state;
    }
}

const Input = ({
    children,
    className,
    size = 'small',
    pill,
    disabled = false,
    display = 'block',
    width = 'w-full',
    ...props
}, ref) => {
    const [inputState, dispatch] = useReducer(inputReducer, {value: ''});

    const {id, onInput} = props;
    const {value} = inputState;

    useEffect(() => {
        if (props.type === 'number') {
            onInput(id, parseInt(value))
        } else {
            onInput(id, value);
        }
    }, [id, onInput, value])

    const changeHandler = event => { dispatch( {type: 'CHANGE', val: event.target.value}); }
    
    const element = props.element === 'input' ? (
        <input id={props.id} name={props.name} type={props.type} placeholder={props.placeholder}
        onChange={changeHandler} value={inputState.value} ref={props.ref} disabled={disabled}
        className={cls(`
            ${classes.base}
            ${classes.size[size]}
            ${pill && classes.pill}
            ${disabled && classes.disabled}
            ${display}
            ${className}
        `)}
        />) : (<textarea id={props.id} name={props.name} rows={props.rows || 3} onChange={changeHandler}
        value={inputState.value} ref={ref} disabled={disabled}
        className={cls(`
            ${classes.base}
            ${classes.size[size]}
            ${pill && classes.pill}
            ${disabled && classes.disabled}
            ${display}
            ${className}
        `)}
        />
    );

    return (
        <span className={`${display} ${width} my-1 flex justify-between`}>
            {props.label ? (<label htmlFor={props.id}>{props.label}</label>) : ''}{element}
        </span>
    );
};

export default forwardRef(Input);
