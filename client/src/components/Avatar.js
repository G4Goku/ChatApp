import React from 'react';
import { initials } from '../chat/format';

/** Initials in a circle (people) or a rounded square (groups), with an optional online dot. */
export default function Avatar({ name, group = false, online = false, size = 'md' }) {
  return (
    <span className={`avatar avatar--${size}${group ? ' avatar--group' : ''}`} aria-hidden="true">
      {initials(name)}
      {online && <span className="avatar__presence" />}
    </span>
  );
}
