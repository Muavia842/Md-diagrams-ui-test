'use client'

import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { GripVertical } from 'lucide-react'

export interface MenuItem {
  label: string
  icon?: React.ReactNode
  onClick?: () => void
  submenu?: MenuItem[]
  danger?: boolean
  disabled?: boolean
  separator?: boolean
}

interface Props {
  items: MenuItem[]
  x: number
  y: number
  onClose: () => void
}

export function ContextMenu({ items, x, y, onClose }: Props) {
  const menuRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ x, y })
  const [dragging, setDragging] = useState(false)
  const dragStart = useRef({ mx: 0, my: 0, px: 0, py: 0 })
  const [openSubmenu, setOpenSubmenu] = useState<number | null>(null)
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Track whether menu is ready to close on outside click (avoid closing on the right-click that opened it)
  const readyToCloseRef = useRef(false)

  // Clamp to viewport after mount
  useEffect(() => {
    const el = menuRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const vw = window.innerWidth, vh = window.innerHeight
    let nx = pos.x, ny = pos.y
    if (nx + rect.width > vw - 8) nx = vw - rect.width - 8
    if (ny + rect.height > vh - 8) ny = vh - rect.height - 8
    if (nx < 8) nx = 8
    if (ny < 8) ny = 8
    if (nx !== pos.x || ny !== pos.y) setPos({ x: nx, y: ny })
  }, [])

  // Outside click to close — attach with a delay so the right-click that opened the menu doesn't immediately close it
  useEffect(() => {
    const timer = setTimeout(() => {
      readyToCloseRef.current = true
    }, 100)

    const handlePointerDown = (e: PointerEvent) => {
      if (!readyToCloseRef.current) return
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose()
      }
    }

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }

    document.addEventListener('pointerdown', handlePointerDown, true)
    document.addEventListener('keydown', handleKey)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('pointerdown', handlePointerDown, true)
      document.removeEventListener('keydown', handleKey)
    }
  }, [onClose])

  // Drag handle
  const onDragHandleDown = (e: React.MouseEvent) => {
    setDragging(true)
    dragStart.current = { mx: e.clientX, my: e.clientY, px: pos.x, py: pos.y }
    e.preventDefault()
    e.stopPropagation()
  }

  useEffect(() => {
    if (!dragging) return
    const handleMove = (e: MouseEvent) => {
      setPos({
        x: dragStart.current.px + e.clientX - dragStart.current.mx,
        y: dragStart.current.py + e.clientY - dragStart.current.my,
      })
    }
    const handleUp = () => setDragging(false)
    document.addEventListener('mousemove', handleMove)
    document.addEventListener('mouseup', handleUp)
    return () => {
      document.removeEventListener('mousemove', handleMove)
      document.removeEventListener('mouseup', handleUp)
    }
  }, [dragging])

  const menuStyle: React.CSSProperties = {
    position: 'fixed',
    left: pos.x,
    top: pos.y,
    background: 'var(--menu-bg)',
    border: '1px solid var(--border-color)',
    borderRadius: 10,
    boxShadow: 'var(--menu-shadow)',
    zIndex: 9999,
    minWidth: 190,
    userSelect: 'none',
  }

  const itemBaseStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '8px 14px',
    fontSize: 13,
    cursor: 'pointer',
    position: 'relative',
  }

  const handleItemClick = (item: MenuItem, e: React.MouseEvent) => {
    e.stopPropagation()
    if (item.disabled || item.submenu) return
    item.onClick?.()
    onClose()
  }

  return createPortal(
    <div
      ref={menuRef}
      style={menuStyle}
      // Stop ALL pointer events from bubbling up to the canvas
      onPointerDown={e => e.stopPropagation()}
      onMouseDown={e => e.stopPropagation()}
      onClick={e => e.stopPropagation()}
      onContextMenu={e => { e.preventDefault(); e.stopPropagation() }}
    >
      {/* Drag handle */}
      <div
        onMouseDown={onDragHandleDown}
        style={{
          display: 'flex',
          justifyContent: 'center',
          padding: '5px 0',
          cursor: 'move',
          borderBottom: '1px solid var(--border-color)',
          color: 'var(--text-secondary)',
        }}
      >
        <GripVertical size={14} />
      </div>

      {items.map((item, i) => {
        if ((item as any).separator) {
          return <div key={i} style={{ height: 1, background: 'var(--border-color)', margin: '3px 0' }} />
        }

        const isDisabled = !!item.disabled

        return (
          <div
            key={i}
            style={{
              ...itemBaseStyle,
              color: item.danger ? '#dc2626' : isDisabled ? 'var(--text-secondary)' : 'var(--text-primary)',
              opacity: isDisabled ? 0.5 : 1,
              cursor: isDisabled ? 'not-allowed' : 'pointer',
            }}
            onClick={(e) => handleItemClick(item, e)}
            onMouseEnter={() => {
              if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
              setOpenSubmenu(item.submenu ? i : null)
            }}
            onMouseLeave={() => {
              closeTimerRef.current = setTimeout(() => setOpenSubmenu(null), 150)
            }}
            className="menu-item-hover"
          >
            {item.icon && (
              <span style={{ width: 16, display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                {item.icon}
              </span>
            )}
            <span style={{ flex: 1 }}>{item.label}</span>
            {item.submenu && (
              <span style={{ color: 'var(--text-secondary)', fontSize: 10 }}>▶</span>
            )}

            {item.submenu && openSubmenu === i && (
              <div
                style={{
                  position: 'absolute',
                  left: '100%',
                  top: 0,
                  background: 'var(--menu-bg)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 10,
                  boxShadow: 'var(--menu-shadow)',
                  minWidth: 160,
                  zIndex: 10000,
                }}
                onMouseEnter={() => { if (closeTimerRef.current) clearTimeout(closeTimerRef.current) }}
                onMouseLeave={() => { closeTimerRef.current = setTimeout(() => setOpenSubmenu(null), 150) }}
              >
                {item.submenu.map((sub, j) => (
                  <div
                    key={j}
                    style={{
                      ...itemBaseStyle,
                      color: sub.danger ? '#dc2626' : 'var(--text-primary)',
                    }}
                    onClick={(e) => {
                      e.stopPropagation()
                      if (!sub.disabled) {
                        sub.onClick?.()
                        onClose()
                      }
                    }}
                    className="menu-item-hover"
                  >
                    {sub.label}
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>,
    document.body
  )
}
