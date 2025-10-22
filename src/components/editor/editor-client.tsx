
'use client';

import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useFirestore, useDoc, useMemoFirebase, useUser, errorEmitter, FirestorePermissionError } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

import { PageContent, PageComponent, ComponentType } from '@/lib/types';
import { ComponentPalette } from './component-palette';
import { InspectorPanel } from './inspector-panel';
import { Button } from '../ui/button';
import { Loader2, Save, ArrowLeft, Dot, Link as LinkIcon, Globe, Settings, SlidersHorizontal, PanelLeft, X } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { Switch } from '../ui/switch';
import { Label } from '../ui/label';
import Link from 'next/link';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Canvas } from './canvas';
import { useIsMobile } from '@/hooks/use-mobile';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '../ui/sheet';


interface EditorClientProps {
  pageId: string;
}

const generateId = () => `comp_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

const createNewComponent = (type: ComponentType): PageComponent => {
  const id = generateId();
  switch (type) {
    case 'Section':
      return { id, type: 'Section', props: { backgroundColor: 'transparent', padding: '16px', display: 'block', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start', gap: '16px' }, children: [] };
    case 'Columns':
        return { id, type: 'Columns', props: { numberOfColumns: 2, gap: '16px' }, children: { '0': [], '1': [] } };
    case 'Heading':
      return { id, type: 'Heading', props: { text: 'New Heading', level: 'h2', align: 'left', padding: '0px' } };
    case 'Text':
      return { id, type: 'Text', props: { text: 'This is a new text block. Click to edit.', align: 'left', fontFamily: 'Inter', fontWeight: 'normal', fontStyle: 'normal', textDecoration: 'none', padding: '0px' } };
    case 'Button':
      return { id, type: 'Button', props: { text: 'Click Me', href: '#', align: 'left', padding: '0px' } };
    case 'Image':
      return { id, type: 'Image', props: { src: 'https://picsum.photos/seed/1/600/400', alt: 'Placeholder image', width: 600, height: 400, padding: '0px', align: 'center' } };
    case 'Navbar':
      return { id, type: 'Navbar', props: { backgroundColor: '#FFFFFF', logoText: 'LandEase', logoImageUrl: '', links: [{text: 'Home', href: '#'}, {text: 'About', href: '#'}, {text: 'Contact', href: '#'}] } };
    case 'Footer':
      return { id, type: 'Footer', props: { backgroundColor: '#1F2937', copyrightText: `© ${new Date().getFullYear()} Your Company. All rights reserved.` } };
    case 'Video':
      return { id, type: 'Video', props: { src: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', padding: '0px', align: 'center' } };
    case 'Form':
      return { id, type: 'Form', props: { title: 'Contact Us', description: 'Fill out the form below and we will get back to you.', buttonText: 'Submit', padding: '16px', align: 'center' } };
    default:
      throw new Error(`Unknown component type: ${type}`);
  }
};


export function EditorClient({ pageId }: EditorClientProps) {
  const firestore = useFirestore();
  const { user, loading: isUserLoading } = useUser();
  const pageDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'pages', pageId);
  }, [firestore, pageId, user]);

  const { data: pageData, isLoading: isPageLoading, error: pageError } = useDoc(pageDocRef);

  const [pageName, setPageName] = useState('');
  const [content, setContent] = useState<PageContent>([]);
  const [isPublished, setIsPublished] = useState(false);
  const [pageBackgroundColor, setPageBackgroundColor] = useState('#FFFFFF');
  const [selectedComponent, setSelectedComponent] = useState<PageComponent | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const { toast } = useToast();
  const router = useRouter();
  const isMobile = useIsMobile();
  
  const [leftPanel, setLeftPanel] = useState<'components' | null>(null);
  const [rightPanel, setRightPanel] = useState<'properties' | null>(null);

  
  useEffect(() => {
    if (pageData) {
      setPageName(pageData.pageName || '');
      setContent(pageData.content || []);
      setIsPublished(pageData.published || false);
      setPageBackgroundColor(pageData.pageBackgroundColor || '#FFFFFF');
    }
  }, [pageData]);


  // Keyboard shortcut for deleting component
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.key === 'Delete' || e.key === 'Backspace')) {
        // Prevent browser back navigation on Backspace
        if (e.key === 'Backspace' && (e.target as HTMLElement).tagName !== 'INPUT' && (e.target as HTMLElement).tagName !== 'TEXTAREA') {
          e.preventDefault();
        }
        
        if (selectedComponent) {
            // Check if focus is not inside an input field
            const activeElement = document.activeElement;
            if (activeElement && (activeElement.tagName === 'INPUT' || activeElement.tagName === 'TEXTAREA')) {
                return;
            }
          deleteComponent(selectedComponent.id);
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedComponent, content]); // Depend on content to get the latest version
  
  const updateComponentProps = (id: string, newProps: any) => {
    const newContent = JSON.parse(JSON.stringify(content));
    
    const updateRecursively = (components: PageComponent[]): boolean => {
      for (let i = 0; i < components.length; i++) {
        let component = components[i];
        if (component.id === id) {
          if (component.type === 'Columns' && newProps.numberOfColumns) {
              const currentChildren = (component.children || {}) as Record<string, PageComponent[]>;
              const newChildrenCount = newProps.numberOfColumns;
              const newChildren: Record<string, PageComponent[]> = {};
              for (let j = 0; j < newChildrenCount; j++) {
                newChildren[String(j)] = currentChildren[String(j)] || [];
              }
              component.children = newChildren;
          }
          components[i].props = { ...components[i].props, ...newProps };
          return true;
        }
        if (component.children) {
          if (component.type === 'Columns' && typeof component.children === 'object' && !Array.isArray(component.children)) {
            const columns = component.children as Record<string, PageComponent[]>;
            for (const colKey in columns) {
              if (updateRecursively(columns[colKey])) return true;
            }
          } else if (Array.isArray(component.children)) {
            if (updateRecursively(component.children as PageComponent[])) return true;
          }
        }
      }
      return false;
    }
    
    updateRecursively(newContent);
    setContent(newContent);
    setIsDirty(true);
    // Also update the selected component state to reflect the prop changes instantly in the inspector
    if (selectedComponent && selectedComponent.id === id) {
        setSelectedComponent(prev => prev ? { ...prev, props: { ...prev.props, ...newProps }} : null);
    }
  };

  const deleteComponent = (id: string) => {
    if (selectedComponent && selectedComponent.id === id) {
      setSelectedComponent(null);
    }
    const deleteRecursively = (items: PageComponent[]): PageComponent[] => {
        return items.filter(item => {
            if (item.id === id) return false;
            if (item.children) {
                if (item.type === 'Columns' && typeof item.children === 'object' && !Array.isArray(item.children)) {
                    const newChildren: Record<string, PageComponent[]> = {};
                    const columns = item.children as Record<string, PageComponent[]>;
                    for(const colKey in columns) {
                        newChildren[colKey] = deleteRecursively(columns[colKey]);
                    }
                    item.children = newChildren;
                } else if (Array.isArray(item.children)) {
                    item.children = deleteRecursively(item.children as PageComponent[]);
                }
            }
            return true;
        });
    };
    setContent(prev => deleteRecursively(JSON.parse(JSON.stringify(prev))));
    setIsDirty(true);
  };

  const handleAddComponent = (type: ComponentType, parentId: string | null, targetId: string | null = null, position: 'top' | 'bottom' = 'top', columnIndex?: number) => {
    const newComponent = createNewComponent(type);
    
    const addRecursively = (items: PageComponent[]): PageComponent[] => {
      // Add to root level
      if (parentId === null) {
        if (targetId === null) { // Add to end of root
          return [...items, newComponent];
        }
        // Add before or after a specific root component
        const targetIndex = items.findIndex(item => item.id === targetId);
        if (targetIndex !== -1) {
            const newItems = [...items];
            newItems.splice(targetIndex + (position === 'bottom' ? 1 : 0), 0, newComponent);
            return newItems;
        }
        return [...items, newComponent]; // Fallback to adding at the end
      }

      return items.map(item => {
        if (item.id === parentId) {
            if (item.type === 'Columns' && item.children && typeof item.children === 'object' && !Array.isArray(item.children) && columnIndex !== undefined) {
                const newChildren = {...(item.children as Record<string, PageComponent[]>)};
                const colKey = String(columnIndex);
                const targetColumn = newChildren[colKey] || [];
                const targetIndex = targetColumn.findIndex(child => child.id === targetId);
                
                if (targetId === null) { // dropped on column bg
                    targetColumn.push(newComponent);
                } else if (targetIndex !== -1) {
                    targetColumn.splice(targetIndex + (position === 'bottom' ? 1 : 0), 0, newComponent);
                } else {
                    targetColumn.push(newComponent); // fallback
                }
                newChildren[colKey] = targetColumn;
                return { ...item, children: newChildren };
            } else if (item.type === 'Section' && Array.isArray(item.children)) {
                const newChildren = [...(item.children as PageComponent[])];
                if (targetId === null) {
                    newChildren.push(newComponent);
                } else {
                    const targetIndex = newChildren.findIndex(child => child.id === targetId);
                    if (targetIndex !== -1) {
                        newChildren.splice(targetIndex + (position === 'bottom' ? 1 : 0), 0, newComponent);
                    } else {
                        newChildren.push(newComponent);
                    }
                }
                return { ...item, children: newChildren };
            }
        } else if (item.children) {
            if (item.type === 'Columns' && typeof item.children === 'object' && !Array.isArray(item.children)) {
                 const newChildren: Record<string, PageComponent[]> = {};
                 const columns = item.children as Record<string, PageComponent[]>;
                 for(const colKey in columns) {
                    newChildren[colKey] = addRecursively(columns[colKey]);
                 }
                 return { ...item, children: newChildren };
            } else if (Array.isArray(item.children)) {
                return { ...item, children: addRecursively(item.children as PageComponent[]) };
            }
        }
        return item;
      });
    };

    setContent(prev => addRecursively(JSON.parse(JSON.stringify(prev))));
    setSelectedComponent(newComponent);
    setIsDirty(true);
    if(isMobile) {
      setLeftPanel(null);
      setRightPanel('properties');
    }
  };

  const handleMoveComponent = (draggedId: string, targetId: string | null, parentId: string | null, position: 'top' | 'bottom', columnIndex?: number) => {
    if (draggedId === targetId) return;

    let componentToMove: PageComponent | null = null;
  
    const removeComponent = (items: PageComponent[]): PageComponent[] => {
      return items.filter(item => {
        if (item.id === draggedId) {
          componentToMove = item;
          return false;
        }
        if (item.children) {
           if (item.type === 'Columns' && typeof item.children === 'object' && !Array.isArray(item.children)) {
               const newChildren: Record<string, PageComponent[]> = {};
               const columns = item.children as Record<string, PageComponent[]>;
               for(const colKey in columns) {
                  newChildren[colKey] = removeComponent(columns[colKey]);
               }
               item.children = newChildren;
           } else if (Array.isArray(item.children)) {
               item.children = removeComponent(item.children as PageComponent[]);
           }
        }
        return true;
      });
    };

    const contentAfterRemoval = removeComponent(JSON.parse(JSON.stringify(content)));
    if (!componentToMove) return;

    const insertComponent = (items: PageComponent[]): PageComponent[] => {
      if (parentId) {
        return items.map(item => {
          if (item.id === parentId) {
            if (item.type === 'Columns' && item.children && typeof item.children === 'object' && !Array.isArray(item.children) && columnIndex !== undefined) {
                const newChildren = {...(item.children as Record<string, PageComponent[]>)};
                const colKey = String(columnIndex);
                const targetColumn = newChildren[colKey] || [];
                if (targetId) {
                    const targetIndex = targetColumn.findIndex(c => c.id === targetId);
                    if (targetIndex !== -1) {
                        targetColumn.splice(targetIndex + (position === 'bottom' ? 1: 0), 0, componentToMove!);
                    } else {
                        targetColumn.push(componentToMove!);
                    }
                } else { // dropped on column bg
                    targetColumn.push(componentToMove!);
                }
                newChildren[colKey] = targetColumn;
                return { ...item, children: newChildren };
            } else if (item.type === 'Section' && Array.isArray(item.children)) {
                const newChildren = [...(item.children as PageComponent[])];
                if (targetId) {
                    const targetIndex = newChildren.findIndex(c => c.id === targetId);
                    if (targetIndex !== -1) {
                        newChildren.splice(targetIndex + (position === 'bottom' ? 1: 0), 0, componentToMove!);
                    } else {
                        newChildren.push(componentToMove!);
                    }
                } else {
                    newChildren.push(componentToMove!);
                }
                return { ...item, children: newChildren };
            }
          } else if (item.children) {
            if (item.type === 'Columns' && typeof item.children === 'object' && !Array.isArray(item.children)) {
                const newChildren: Record<string, PageComponent[]> = {};
                const columns = item.children as Record<string, PageComponent[]>;
                for(const colKey in columns) {
                    newChildren[colKey] = insertComponent(columns[colKey]);
                }
                return { ...item, children: newChildren };
            } else if (Array.isArray(item.children)) {
                return { ...item, children: insertComponent(item.children as PageComponent[]) };
            }
          }
          return item;
        });
      } else { // Dropped on root
          const newItems = [...items];
          if (targetId) {
            const targetIndex = newItems.findIndex(c => c.id === targetId);
            if (targetIndex !== -1) {
                newItems.splice(targetIndex + (position === 'bottom' ? 1: 0), 0, componentToMove!);
            } else {
                newItems.push(componentToMove!); // Fallback
            }
          } else {
            newItems.push(componentToMove!); // Dropped on canvas bg
          }
          return newItems;
      }
    };
    
    setContent(insertComponent(contentAfterRemoval));
    setIsDirty(true);
  };


  const handleSave = async (publishedState = isPublished) => {
    if (!pageDocRef || !user) return;
    setIsSaving(true);
    const dataToSave = {
      userId: user.uid,
      pageName,
      content: JSON.parse(JSON.stringify(content)),
      lastUpdated: serverTimestamp(),
      pageBackgroundColor,
      published: publishedState
    };

    setDoc(pageDocRef, dataToSave, { merge: true })
      .then(() => {
        toast({
          title: 'Halaman Berhasil Disimpan!',
          description: 'Perubahan Anda telah disimpan.',
        });
        setIsDirty(false);
      })
      .catch((error) => {
        const permissionError = new FirestorePermissionError({
            path: pageDocRef.path,
            operation: 'update',
            requestResourceData: dataToSave,
        });
        errorEmitter.emit('permission-error', permissionError);
      })
      .finally(() => {
        setIsSaving(false);
      });
  };

  const handlePublishToggle = (published: boolean) => {
    setIsPublished(published);
    handleSave(published);
  }

  const [publicUrl, setPublicUrl] = useState('');

  useEffect(() => {
    // This check ensures window is defined, making the code server-side rendering friendly.
    if (typeof window !== 'undefined') {
        setPublicUrl(`${window.location.origin}/p/${pageId}`);
    }
  }, [pageId]);

  if (isUserLoading || (isPageLoading && pageDocRef)) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  
  if (pageData && user && pageData.userId !== user.uid) {
     return (
      <div className="flex h-screen w-full items-center justify-center">
          <div className="text-center p-4">
              <h2 className="text-2xl font-bold text-destructive mb-2">Akses Ditolak</h2>
              <p className="text-muted-foreground max-w-md mx-auto">Anda tidak memiliki izin untuk mengedit halaman ini.</p>
              <Button onClick={() => router.push('/dashboard')} className="mt-4">Ke Dasbor</Button>
          </div>
      </div>
    )
  }

  if (pageError) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
          <div className="text-center p-4">
              <h2 className="text-2xl font-bold text-destructive mb-2">Gagal Memuat Halaman</h2>
              <p className="text-muted-foreground max-w-md mx-auto">Tidak dapat memuat data halaman. Anda mungkin tidak memiliki izin atau halaman tersebut telah dihapus.</p>
              <Button onClick={() => router.push('/dashboard')} className="mt-4">Ke Dasbor</Button>
          </div>
      </div>
    )
  }

  const handleSelectComponent = (component: PageComponent | null) => {
    setSelectedComponent(component);
    if(isMobile && component) {
      setRightPanel('properties');
    }
  }

  const PalettePanel = () => (
    <div className='w-full bg-background border-r h-full overflow-y-auto'>
      <div className="p-2 flex items-center justify-between text-sm font-medium border-b">
        <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4"/>
            <span>Komponen</span>
        </div>
        {isMobile && <Button variant="ghost" size="icon" onClick={() => setLeftPanel(null)}><X className="h-4 w-4"/></Button>}
      </div>
      <ComponentPalette />
    </div>
  );

  const PropertiesPanel = () => (
    <div className='w-full bg-background border-l h-full overflow-y-auto'>
       <div className="p-2 flex items-center justify-between text-sm font-medium border-b">
          <div className="flex items-center gap-2">
              <Settings className="h-4 w-4"/>
              <span>Properti</span>
          </div>
          {isMobile && <Button variant="ghost" size="icon" onClick={() => setRightPanel(null)}><X className="h-4 w-4"/></Button>}
        </div>
      <InspectorPanel
          selectedComponent={selectedComponent}
          onUpdateComponent={updateComponentProps}
          onClearSelection={() => setSelectedComponent(null)}
          pageBackgroundColor={pageBackgroundColor}
          onUpdatePageBackgroundColor={(color) => {
          setPageBackgroundColor(color);
          setIsDirty(true);
          }}
      />
    </div>
  )


  return (
    <TooltipProvider>
      <div className="flex flex-col h-screen bg-muted">
        <header className="flex items-center justify-between h-16 px-2 md:px-4 border-b bg-background z-10 shrink-0">
          <div className="flex items-center gap-2 md:gap-4">
            <Button variant="outline" size="icon" onClick={() => router.push('/dashboard')}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            {isMobile ? (
              <Sheet open={leftPanel === 'components'} onOpenChange={(isOpen) => setLeftPanel(isOpen ? 'components' : null)}>
                <SheetTrigger asChild>
                  <Button variant="outline" size="icon">
                    <PanelLeft className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-[300px] p-0">
                  <SheetHeader>
                    <SheetTitle className="sr-only">Komponen</SheetTitle>
                  </SheetHeader>
                  <PalettePanel />
                </SheetContent>
              </Sheet>
            ) : (
              <input 
                type="text" 
                value={pageName} 
                onChange={(e) => {
                  setPageName(e.target.value)
                  setIsDirty(true)
                }}
                className="font-semibold text-lg bg-transparent border-none focus:ring-0 p-0"
              />
            )}
          </div>

          {!isMobile && (
            <div className="flex-1 flex justify-center">
              <input 
                type="text" 
                value={pageName} 
                onChange={(e) => {
                  setPageName(e.target.value)
                  setIsDirty(true)
                }}
                className="font-semibold text-lg bg-transparent border-none focus:ring-0 p-0 text-center"
              />
            </div>
          )}

          <div className="flex items-center gap-2 md:gap-4">
             {isMobile ? (
              <Sheet open={rightPanel === 'properties'} onOpenChange={(isOpen) => setRightPanel(isOpen ? 'properties' : null)}>
                <SheetTrigger asChild>
                  <Button variant="outline" size="icon">
                    <Settings className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-[300px] p-0">
                  <SheetHeader>
                    <SheetTitle className="sr-only">Properti</SheetTitle>
                  </SheetHeader>
                  <PropertiesPanel />
                </SheetContent>
              </Sheet>
            ) : (
              <>
                 <Tooltip>
                  <TooltipTrigger>
                    <div className="relative">
                      {isDirty && !isSaving && <Dot className="absolute -top-3 -right-3 h-8 w-8 text-primary animate-pulse" />}
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Anda memiliki perubahan yang belum disimpan</p>
                  </TooltipContent>
                </Tooltip>

                {isPublished && publicUrl && (
                    <Button variant="outline" size="sm" asChild>
                        <Link href={publicUrl} target="_blank">
                            <LinkIcon className="mr-2 h-4 w-4" />
                            Lihat Halaman
                        </Link>
                    </Button>
                )}

                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="secondary" size="sm">
                            <Globe className="mr-2 h-4 w-4" />
                            Publikasikan
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                        <AlertDialogTitle>Pengaturan Publikasi</AlertDialogTitle>
                        <AlertDialogDescription>
                            Mempublikasikan halaman Anda akan membuatnya dapat diakses oleh siapa saja dengan URL publik. 
                            Anda dapat membatalkan publikasi kapan saja.
                        </AlertDialogDescription>
                        </AlertDialogHeader>
                        <div className="flex items-center space-x-2 my-4">
                            <Switch id="publish-toggle" checked={isPublished} onCheckedChange={handlePublishToggle} disabled={isSaving} />
                            <Label htmlFor="publish-toggle">{isPublished ? 'Diterbitkan' : 'Tidak Diterbitkan'}</Label>
                        </div>
                        {isPublished && publicUrl && (
                            <div className="space-y-2">
                              <Label>URL Publik</Label>
                              <div className="flex items-center gap-2">
                                <input readOnly value={publicUrl} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" />
                                <Button variant="outline" size="sm" onClick={() => {
                                    navigator.clipboard.writeText(publicUrl);
                                    toast({ title: 'Disalin ke papan klip!' });
                                }}>Salin</Button>
                              </div>
                            </div>
                        )}
                        <AlertDialogFooter>
                        <AlertDialogCancel>Tutup</AlertDialogCancel>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
              </>
            )}

            <Button onClick={() => handleSave()} disabled={isSaving || !isDirty} size={isMobile ? 'icon' : 'default'}>
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              <span className="sr-only sm:not-sr-only">{isSaving ? 'Menyimpan...' : 'Simpan'}</span>
            </Button>
          </div>
        </header>
        <div className="flex-grow flex overflow-hidden">
          {!isMobile && (
            <aside className='w-80 bg-background border-r h-full overflow-y-auto'>
              <PalettePanel />
            </aside>
          )}
          
          <div className="flex-grow flex flex-col overflow-hidden">
             <main className="flex-grow overflow-auto relative">
                <Canvas
                    content={content}
                    onSelectComponent={handleSelectComponent}
                    selectedComponent={selectedComponent}
                    onDeleteComponent={deleteComponent}
                    onAddComponent={handleAddComponent}
                    onMoveComponent={handleMoveComponent}
                    pageBackgroundColor={pageBackgroundColor}
                />
            </main>
          </div>

          {!isMobile && (
             <aside className="w-96 bg-background border-l h-full overflow-y-auto">
               <PropertiesPanel />
            </aside>
          )}

        </div>
      </div>
    </TooltipProvider>
  );
}
 