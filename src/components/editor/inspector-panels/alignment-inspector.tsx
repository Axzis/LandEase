
'use client';

import { PageComponent } from '@/lib/types';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';

interface AlignmentInspectorProps {
  component: PageComponent;
  onUpdate: (id: string, newProps: { align: string }) => void;
}

export function AlignmentInspector({ component, onUpdate }: AlignmentInspectorProps) {
  const { id, props } = component;
  const { align } = props;

  return (
    <>
      <Separator />
      <div className="space-y-2">
        <Label htmlFor={`align-${id}`}>Alignment</Label>
        <Select value={align} onValueChange={(value) => onUpdate(id, { align: value })}>
          <SelectTrigger id={`align-${id}`}>
            <SelectValue placeholder="Select alignment" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="left">Left</SelectItem>
            <SelectItem value="center">Center</SelectItem>
            <SelectItem value="right">Right</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </>
  );
}
