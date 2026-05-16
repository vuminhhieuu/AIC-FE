import React, { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button.jsx'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { Textarea } from '@/components/ui/textarea.jsx'
import { Trash2, RotateCcw, User, Car, Dog, Plane, Home, Tree, Coffee, Bike, Glasses } from 'lucide-react'

const SketchTool = ({ onSketchChange }) => {
  const canvasRef = useRef(null)
  const [selectedColor, setSelectedColor] = useState('#000000')
  const [placedObjects, setPlacedObjects] = useState([])
  const [maxObjects, setMaxObjects] = useState('')
  const [enabled, setEnabled] = useState(true)
  const [logicMode, setLogicMode] = useState('AND') // AND or OR
  
  // Predefined colors
  const colors = [
    { name: 'BLACK', value: '#000000' },
    { name: 'BLUE', value: '#3b82f6' },
    { name: 'BROWN', value: '#a16207' },
    { name: 'GREEN', value: '#16a34a' },
    { name: 'GREY', value: '#6b7280' },
    { name: 'ORANGE', value: '#ea580c' },
    { name: 'PINK', value: '#ec4899' },
    { name: 'PURPLE', value: '#9333ea' },
    { name: 'RED', value: '#dc2626' },
    { name: 'WHITE', value: '#ffffff' },
    { name: 'YELLOW', value: '#eab308' }
  ]

  // Predefined objects with icons
  const objects = [
    { name: 'person', icon: User, label: 'Person' },
    { name: 'car', icon: Car, label: 'Car' },
    { name: 'dog', icon: Dog, label: 'Dog' },
    { name: 'plane', icon: Plane, label: 'Plane' },
    { name: 'house', icon: Home, label: 'House' },
    { name: 'tree', icon: Tree, label: 'Tree' },
    { name: 'coffee', icon: Coffee, label: 'Coffee' },
    { name: 'bike', icon: Bike, label: 'Bike' },
    { name: 'glasses', icon: Glasses, label: 'Glasses' }
  ]

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    
    // Draw grid
    ctx.strokeStyle = '#e5e7eb'
    ctx.lineWidth = 1
    
    // Vertical lines
    for (let x = 0; x <= canvas.width; x += 40) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, canvas.height)
      ctx.stroke()
    }
    
    // Horizontal lines
    for (let y = 0; y <= canvas.height; y += 40) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(canvas.width, y)
      ctx.stroke()
    }

    // Draw placed objects
    placedObjects.forEach(obj => {
      ctx.fillStyle = obj.color
      ctx.fillRect(obj.x - 15, obj.y - 15, 30, 30)
      
      // Draw object label
      ctx.fillStyle = '#000000'
      ctx.font = '12px Arial'
      ctx.textAlign = 'center'
      ctx.fillText(obj.type, obj.x, obj.y + 25)
    })
  }, [placedObjects])

  const handleCanvasClick = (e) => {
    if (!enabled) return
    
    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    
    // Snap to grid
    const gridX = Math.round(x / 40) * 40
    const gridY = Math.round(y / 40) * 40
    
    // Add a default object (person) at clicked position
    const newObject = {
      id: Date.now(),
      type: 'person',
      x: gridX,
      y: gridY,
      color: selectedColor
    }
    
    setPlacedObjects(prev => [...prev, newObject])
    
    // Notify parent component
    if (onSketchChange) {
      onSketchChange({
        objects: [...placedObjects, newObject],
        maxObjects,
        enabled,
        logicMode
      })
    }
  }

  const handleObjectDrag = (objectType) => {
    // This would be implemented with more complex drag and drop logic
    // For now, we'll add the object to the center of the canvas
    const newObject = {
      id: Date.now(),
      type: objectType,
      x: 200, // Center of canvas
      y: 150,
      color: selectedColor
    }
    
    setPlacedObjects(prev => [...prev, newObject])
    
    if (onSketchChange) {
      onSketchChange({
        objects: [...placedObjects, newObject],
        maxObjects,
        enabled,
        logicMode
      })
    }
  }

  const clearCanvas = () => {
    setPlacedObjects([])
    if (onSketchChange) {
      onSketchChange({
        objects: [],
        maxObjects,
        enabled,
        logicMode
      })
    }
  }

  const undoLast = () => {
    const newObjects = placedObjects.slice(0, -1)
    setPlacedObjects(newObjects)
    if (onSketchChange) {
      onSketchChange({
        objects: newObjects,
        maxObjects,
        enabled,
        logicMode
      })
    }
  }

  return (
    <div className="space-y-4">
      {/* Objects Palette */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center space-x-2">
            <span className="text-red-600">⏳</span>
            <span>Objects & colors of the scene</span>
          </CardTitle>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <input
                type="radio"
                id="enabled"
                checked={enabled}
                onChange={() => setEnabled(true)}
                className="w-4 h-4"
              />
              <label htmlFor="enabled" className="text-green-600 font-medium">Enabled</label>
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="radio"
                id="disabled"
                checked={!enabled}
                onChange={() => setEnabled(false)}
                className="w-4 h-4"
              />
              <label htmlFor="disabled" className="text-gray-500">Disabled</label>
            </div>
            <span className="text-gray-600">Objects in</span>
            <div className="flex items-center space-x-2">
              <input
                type="radio"
                id="and"
                checked={logicMode === 'AND'}
                onChange={() => setLogicMode('AND')}
                className="w-4 h-4"
              />
              <label htmlFor="and" className="text-blue-600 font-medium">AND</label>
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="radio"
                id="or"
                checked={logicMode === 'OR'}
                onChange={() => setLogicMode('OR')}
                className="w-4 h-4"
              />
              <label htmlFor="or" className="text-gray-500">OR</label>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Object Icons */}
          <div className="grid grid-cols-10 gap-2">
            {objects.map((obj, index) => {
              const IconComponent = obj.icon
              return (
                <Button
                  key={obj.name}
                  variant="outline"
                  size="sm"
                  className="h-12 w-12 p-1"
                  onClick={() => handleObjectDrag(obj.name)}
                  title={obj.label}
                >
                  <IconComponent className="h-6 w-6" />
                </Button>
              )
            })}
          </div>

          {/* Color Palette */}
          <div className="grid grid-cols-11 gap-1">
            {colors.map((color) => (
              <button
                key={color.name}
                className={`h-8 w-full border-2 ${
                  selectedColor === color.value ? 'border-gray-800' : 'border-gray-300'
                }`}
                style={{ backgroundColor: color.value }}
                onClick={() => setSelectedColor(color.value)}
                title={color.name}
              />
            ))}
          </div>

          {/* Canvas */}
          <div className="border-2 border-gray-300 rounded">
            <canvas
              ref={canvasRef}
              width={400}
              height={300}
              className="cursor-crosshair"
              onClick={handleCanvasClick}
            />
          </div>

          {/* Max Objects Input */}
          <Textarea
            placeholder="Max Obj: e.g.: 2 person 3 car 0 dog, means at most 2 persons, 3 cars, no dogs"
            value={maxObjects}
            onChange={(e) => {
              setMaxObjects(e.target.value)
              if (onSketchChange) {
                onSketchChange({
                  objects: placedObjects,
                  maxObjects: e.target.value,
                  enabled,
                  logicMode
                })
              }
            }}
            className="min-h-[60px]"
          />

          {/* Action Buttons */}
          <div className="flex space-x-2">
            <Button
              variant="destructive"
              size="sm"
              onClick={clearCanvas}
              className="flex items-center space-x-1"
            >
              <Trash2 className="h-4 w-4" />
              <span>Clear</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={undoLast}
              className="flex items-center space-x-1"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Undo</span>
            </Button>
          </div>

          {/* Placed Objects Summary */}
          {placedObjects.length > 0 && (
            <div className="mt-4">
              <h4 className="font-medium mb-2">Placed Objects:</h4>
              <div className="flex flex-wrap gap-1">
                {placedObjects.map((obj) => (
                  <Badge key={obj.id} variant="secondary" className="text-xs">
                    {obj.type}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Next Scene Section */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center space-x-2">
            <span className="text-cyan-600">⏳</span>
            <span>Objects & color next scene</span>
          </CardTitle>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <input
                type="radio"
                id="next-enabled"
                name="next-scene"
                className="w-4 h-4"
              />
              <label htmlFor="next-enabled" className="text-green-600 font-medium">Enabled</label>
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="radio"
                id="next-disabled"
                name="next-scene"
                defaultChecked
                className="w-4 h-4"
              />
              <label htmlFor="next-disabled" className="text-gray-500">Disabled</label>
            </div>
            <span className="text-gray-600">Objects in</span>
            <div className="flex items-center space-x-2">
              <input
                type="radio"
                id="next-and"
                name="next-logic"
                defaultChecked
                className="w-4 h-4"
              />
              <label htmlFor="next-and" className="text-blue-600 font-medium">AND</label>
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="radio"
                id="next-or"
                name="next-logic"
                className="w-4 h-4"
              />
              <label htmlFor="next-or" className="text-gray-500">OR</label>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="border-2 border-gray-300 rounded">
            <canvas
              width={400}
              height={300}
              className="cursor-not-allowed opacity-50"
            />
          </div>
          <Textarea
            placeholder="Max Obj: e.g.: 2 person 3 car 0 dog, means at most 2 persons, 3 cars, no dogs"
            className="min-h-[60px] mt-4"
            disabled
          />
        </CardContent>
      </Card>
    </div>
  )
}

export default SketchTool

