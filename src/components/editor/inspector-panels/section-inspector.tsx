
'use client';

import { SectionComponent } from '@/lib/types';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { BaseInspector } from './base-inspector';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';

interface SectionInspectorProps {
  component: SectionComponent;
  onUpdate: (id: string, newProps: Partial<SectionComponent['props']>) => void;
}

export function SectionInspector({ component, onUpdate }: SectionInspectorProps) {
  const { id, props } = component;
  const { backgroundColor, padding, display, flexDirection, alignItems, justifyContent, gap } = props;

  return (
    <BaseInspector title="Section">
      <div className="grid grid-cols-[80px_1fr] items-center gap-x-2 gap-y-4">
        <Label htmlFor={`backgroundColor-${id}`} className="text-xs">Background</Label>
        <div className="flex items-center gap-2">
          <Input
            type="color"
            id={`backgroundColor-picker-${id}`}
            value={backgroundColor}
            onChange={(e) => onUpdate(id, { backgroundColor: e.target.value })}
            className="p-1 h-8 w-8"
          />
          <Input
            id={`backgroundColor-${id}`}
            value={backgroundColor}
            onChange={(e) => onUpdate(id, { backgroundColor: e.target.value })}
            className="h-8"
          />
        </div>

        <Label htmlFor={`padding-${id}`} className="text-xs">Padding</Label>
        <Input
          id={`padding-${id}`}
          value={padding}
          onChange={(e) => onUpdate(id, { padding: e.target.value })}
          placeholder="16px"
          className="h-8"
        />
      </div>
      
      <Separator />
      
      <h4 className="text-md font-semibold">Layout (Flexbox)</h4>

       <div className="space-y-2">
        <div className="grid grid-cols-[80px_1fr] items-center gap-x-2">
            <Label htmlFor={`display-${id}`} className="text-xs">Display</Label>
            <Select value={display} onValueChange={(value) => onUpdate(id, { display: value })}>
              <SelectTrigger id={`display-${id}`} className="h-8">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="block">Block</SelectItem>
                <SelectItem value="flex">Flex</SelectItem>
              </SelectContent>
            </Select>
        </div>
      </div>

      {display === 'flex' && (
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor={`flexDirection-${id}`} className="text-xs">Direction</Label>
            <Select value={flexDirection} onValueChange={(value) => onUpdate(id, { flexDirection: value })}>
              <SelectTrigger id={`flexDirection-${id}`} className="h-8">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="row">Row</SelectItem>
                <SelectItem value="column">Column</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor={`justifyContent-${id}`} className="text-xs">Justify</Label>
            <Select value={justifyContent} onValueChange={(value) => onUpdate(id, { justifyContent: value })}>
              <SelectTrigger id={`justifyContent-${id}`} className="h-8">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="flex-start">Start</SelectItem>
                <SelectItem value="center">Center</SelectItem>
                <SelectItem value="flex-end">End</SelectItem>
                <SelectItem value="space-between">Between</SelectItem>
                <SelectItem value="space-around">Around</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor={`alignItems-${id}`} className="text-xs">Align</Label>
            <Select value={alignItems} onValueChange={(value) => onUpdate(id, { alignItems: value })}>
              <SelectTrigger id={`alignItems-${id}`} className="h-8">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="flex-start">Start</SelectItem>
                <SelectItem value="center">Center</SelectItem>
                <SelectItem value="flex-end">End</SelectItem>
                <SelectItem value="stretch">Stretch</SelectItem>
              </SelectContent>
            </Select>
          </div>

           <div className="space-y-2">
            <Label htmlFor={`gap-${id}`} className="text-xs">Gap</Label>
            <Input
              id={`gap-${id}`}
              value={gap}
              onChange={(e) => onUpdate(id, { gap: e.target.value })}
              placeholder='16px'
              className="h-8"
            />
          </div>
        </div>
      )}
    </BaseInspector>
  );
}
