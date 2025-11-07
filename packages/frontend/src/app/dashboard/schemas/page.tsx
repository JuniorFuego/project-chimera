'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Container, Stack, Grid } from '@/components/layout';
import { Card, Button } from '@/components/ui';
import { Input, Select, Textarea } from '@/components/ui/Form';

interface AssetSchemaField {
  id: string;
  name: string;
  type: 'string' | 'number' | 'boolean' | 'array' | 'object';
  required: boolean;
  description?: string;
  defaultValue?: any;
  validation?: {
    min?: number;
    max?: number;
    pattern?: string;
    enum?: string[];
  };
}

interface AssetSchema {
  id: string;
  name: string;
  description: string;
  category: string;
  version: string;
  fields: AssetSchemaField[];
  createdAt: Date;
  updatedAt: Date;
  gamesUsing: string[];
}

type ViewMode = 'list' | 'create' | 'edit' | 'preview';

const FIELD_TYPES = [
  { value: 'string', label: 'Text', icon: '📝' },
  { value: 'number', label: 'Number', icon: '🔢' },
  { value: 'boolean', label: 'Boolean', icon: '✅' },
  { value: 'array', label: 'Array', icon: '📋' },
  { value: 'object', label: 'Object', icon: '🗂️' },
];

const SCHEMA_CATEGORIES = [
  { value: 'achievement', label: 'Achievement' },
  { value: 'item', label: 'Item' },
  { value: 'character', label: 'Character' },
  { value: 'collectible', label: 'Collectible' },
  { value: 'badge', label: 'Badge' },
  { value: 'trophy', label: 'Trophy' },
];

/**
 * Asset Schema Management Interface
 * Visual schema builder with drag-and-drop field management
 */
export default function AssetSchemaManagementPage() {
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [schemas, setSchemas] = useState<AssetSchema[]>([]);
  const [selectedSchema, setSelectedSchema] = useState<AssetSchema | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Form state for creating/editing schemas
  const [schemaForm, setSchemaForm] = useState({
    name: '',
    description: '',
    category: '',
    fields: [] as AssetSchemaField[],
  });

  // Mock data loading
  useEffect(() => {
    const loadSchemas = async () => {
      setLoading(true);
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const mockSchemas: AssetSchema[] = [
        {
          id: 'level_achievement',
          name: 'Level Achievement',
          description: 'Achievement for reaching specific levels',
          category: 'achievement',
          version: '1.0.0',
          fields: [
            {
              id: 'level',
              name: 'Level Reached',
              type: 'number',
              required: true,
              description: 'The level the player reached',
              validation: { min: 1, max: 1000 }
            },
            {
              id: 'title',
              name: 'Achievement Title',
              type: 'string',
              required: true,
              description: 'Display title for the achievement'
            },
            {
              id: 'rarity',
              name: 'Rarity',
              type: 'string',
              required: true,
              validation: { enum: ['common', 'rare', 'epic', 'legendary'] }
            }
          ],
          createdAt: new Date('2024-01-15'),
          updatedAt: new Date('2024-01-15'),
          gamesUsing: ['stellar-conquest', 'nebula-raiders']
        },
        {
          id: 'boss_defeat',
          name: 'Boss Defeat',
          description: 'Achievement for defeating major bosses',
          category: 'achievement',
          version: '1.1.0',
          fields: [
            {
              id: 'bossName',
              name: 'Boss Name',
              type: 'string',
              required: true
            },
            {
              id: 'difficulty',
              name: 'Difficulty Level',
              type: 'string',
              required: true,
              validation: { enum: ['normal', 'hard', 'nightmare', 'impossible'] }
            },
            {
              id: 'timeToDefeat',
              name: 'Time to Defeat (seconds)',
              type: 'number',
              required: false,
              validation: { min: 0 }
            }
          ],
          createdAt: new Date('2024-02-01'),
          updatedAt: new Date('2024-02-10'),
          gamesUsing: ['stellar-conquest']
        }
      ];
      
      setSchemas(mockSchemas);
      setLoading(false);
    };

    loadSchemas();
  }, []);

  const addField = () => {
    const newField: AssetSchemaField = {
      id: `field_${Date.now()}`,
      name: '',
      type: 'string',
      required: false,
    };
    setSchemaForm(prev => ({
      ...prev,
      fields: [...prev.fields, newField]
    }));
  };

  const updateField = (index: number, updates: Partial<AssetSchemaField>) => {
    setSchemaForm(prev => ({
      ...prev,
      fields: prev.fields.map((field, i) => 
        i === index ? { ...field, ...updates } : field
      )
    }));
  };

  const removeField = (index: number) => {
    setSchemaForm(prev => ({
      ...prev,
      fields: prev.fields.filter((_, i) => i !== index)
    }));
  };

  const saveSchema = async () => {
    setSaving(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      if (viewMode === 'create') {
        const newSchema: AssetSchema = {
          id: `schema_${Date.now()}`,
          ...schemaForm,
          version: '1.0.0',
          createdAt: new Date(),
          updatedAt: new Date(),
          gamesUsing: []
        };
        setSchemas(prev => [newSchema, ...prev]);
      } else if (viewMode === 'edit' && selectedSchema) {
        setSchemas(prev => prev.map(schema => 
          schema.id === selectedSchema.id
            ? { ...schema, ...schemaForm, updatedAt: new Date() }
            : schema
        ));
      }
      
      setViewMode('list');
      setSchemaForm({ name: '', description: '', category: '', fields: [] });
      setSelectedSchema(null);
    } catch (error) {
      console.error('Failed to save schema:', error);
    } finally {
      setSaving(false);
    }
  };

  const startCreateSchema = () => {
    setSchemaForm({ name: '', description: '', category: '', fields: [] });
    setSelectedSchema(null);
    setViewMode('create');
  };

  const startEditSchema = (schema: AssetSchema) => {
    setSchemaForm({
      name: schema.name,
      description: schema.description,
      category: schema.category,
      fields: [...schema.fields]
    });
    setSelectedSchema(schema);
    setViewMode('edit');
  };

  const previewSchema = (schema: AssetSchema) => {
    setSelectedSchema(schema);
    setViewMode('preview');
  };

  const generatePreviewData = (schema: AssetSchema) => {
    const data: any = {};
    schema.fields.forEach(field => {
      switch (field.type) {
        case 'string':
          if (field.validation?.enum) {
            data[field.name] = field.validation.enum[0];
          } else {
            data[field.name] = `Sample ${field.name}`;
          }
          break;
        case 'number':
          data[field.name] = field.validation?.min || 42;
          break;
        case 'boolean':
          data[field.name] = true;
          break;
        case 'array':
          data[field.name] = ['item1', 'item2'];
          break;
        case 'object':
          data[field.name] = { key: 'value' };
          break;
      }
    });
    return data;
  };

  if (loading) {
    return (
      <Container size="xl" padding="lg" className="min-h-screen flex items-center justify-center">
        <motion.div
          className="text-center space-y-4"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
        >
          <div className="w-16 h-16 mx-auto border-4 border-purple-400 border-t-transparent rounded-full animate-spin" />
          <h2 className="text-xl font-semibold text-gray-300">Loading Schemas...</h2>
        </motion.div>
      </Container>
    );
  }

  return (
    <Container size="full" padding="lg" className="min-h-screen">
      <Stack direction="vertical" spacing="xl">
        {/* Header */}
        <motion.div
          className="flex justify-between items-center"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div>
            <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-purple-400 via-blue-400 to-purple-400 bg-clip-text text-transparent">
              Asset Schema Management
            </h1>
            <p className="text-lg text-gray-400 mt-2">
              Create and manage data structures for your game assets
            </p>
          </div>
          
          {viewMode === 'list' && (
            <Button variant="primary" onClick={startCreateSchema}>
              + Create Schema
            </Button>
          )}
          
          {(viewMode === 'create' || viewMode === 'edit' || viewMode === 'preview') && (
            <Button variant="ghost" onClick={() => setViewMode('list')}>
              ← Back to List
            </Button>
          )}
        </motion.div>

        <AnimatePresence mode="wait">
          {viewMode === 'list' && (
            <motion.div
              key="list"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <Stack direction="vertical" spacing="lg">
                {/* Schema Stats */}
                <Grid cols={{ xs: 2, md: 4 }} gap="md">
                  <Card variant="cosmic" size="sm" glowing>
                    <Stack direction="vertical" align="center" spacing="sm">
                      <div className="text-3xl font-bold text-purple-400">{schemas.length}</div>
                      <div className="text-sm text-gray-400">Total Schemas</div>
                    </Stack>
                  </Card>
                  
                  <Card variant="cosmic" size="sm" glowing>
                    <Stack direction="vertical" align="center" spacing="sm">
                      <div className="text-3xl font-bold text-blue-400">
                        {schemas.reduce((sum, schema) => sum + schema.gamesUsing.length, 0)}
                      </div>
                      <div className="text-sm text-gray-400">Active Integrations</div>
                    </Stack>
                  </Card>
                  
                  <Card variant="cosmic" size="sm" glowing>
                    <Stack direction="vertical" align="center" spacing="sm">
                      <div className="text-3xl font-bold text-yellow-400">
                        {new Set(schemas.flatMap(s => s.category)).size}
                      </div>
                      <div className="text-sm text-gray-400">Categories</div>
                    </Stack>
                  </Card>
                  
                  <Card variant="cosmic" size="sm" glowing>
                    <Stack direction="vertical" align="center" spacing="sm">
                      <div className="text-3xl font-bold text-green-400">
                        {schemas.reduce((sum, schema) => sum + schema.fields.length, 0)}
                      </div>
                      <div className="text-sm text-gray-400">Total Fields</div>
                    </Stack>
                  </Card>
                </Grid>

                {/* Schema List */}
                <Grid cols={{ xs: 1, md: 2, lg: 3 }} gap="lg">
                  {schemas.map((schema) => (
                    <Card key={schema.id} variant="cosmic" size="md" glowing>
                      <Stack direction="vertical" spacing="md">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="text-xl font-semibold text-white">{schema.name}</h3>
                            <p className="text-sm text-gray-400 capitalize">{schema.category}</p>
                          </div>
                          <div className="text-xs text-gray-500">v{schema.version}</div>
                        </div>
                        
                        <p className="text-gray-300 text-sm">{schema.description}</p>
                        
                        <div className="space-y-2">
                          <div className="text-xs text-gray-400">
                            {schema.fields.length} fields • {schema.gamesUsing.length} games using
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {schema.fields.slice(0, 3).map(field => (
                              <span 
                                key={field.id}
                                className="px-2 py-1 bg-gray-700/50 text-xs rounded border border-gray-600/30"
                              >
                                {field.name}
                              </span>
                            ))}
                            {schema.fields.length > 3 && (
                              <span className="px-2 py-1 bg-gray-700/50 text-xs rounded border border-gray-600/30">
                                +{schema.fields.length - 3} more
                              </span>
                            )}
                          </div>
                        </div>
                        
                        <Stack direction="horizontal" spacing="sm">
                          <Button 
                            variant="primary" 
                            size="sm" 
                            onClick={() => previewSchema(schema)}
                            className="flex-1"
                          >
                            Preview
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => startEditSchema(schema)}
                            className="flex-1"
                          >
                            Edit
                          </Button>
                        </Stack>
                      </Stack>
                    </Card>
                  ))}
                </Grid>
              </Stack>
            </motion.div>
          )}

          {(viewMode === 'create' || viewMode === 'edit') && (
            <motion.div
              key="form"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <Stack direction="vertical" spacing="lg">
                {/* Basic Information */}
                <Card variant="cosmic" size="lg" glowing>
                  <Stack direction="vertical" spacing="lg">
                    <h2 className="text-2xl font-semibold">
                      {viewMode === 'create' ? 'Create New Schema' : 'Edit Schema'}
                    </h2>
                    
                    <Grid cols={{ xs: 1, md: 2 }} gap="lg">
                      <Input
                        id="schema-name"
                        label="Schema Name"
                        value={schemaForm.name}
                        onChange={(e) => setSchemaForm(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="e.g., Level Achievement"
                        required
                      />
                      
                      <Select
                        id="schema-category"
                        label="Category"
                        value={schemaForm.category}
                        onChange={(e) => setSchemaForm(prev => ({ ...prev, category: e.target.value }))}
                        options={SCHEMA_CATEGORIES}
                        placeholder="Select category"
                        required
                      />
                    </Grid>
                    
                    <Textarea
                      id="schema-description"
                      label="Description"
                      value={schemaForm.description}
                      onChange={(e) => setSchemaForm(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Describe what this schema represents..."
                      rows={3}
                      required
                    />
                  </Stack>
                </Card>

                {/* Field Builder */}
                <Card variant="cosmic" size="lg" glowing>
                  <Stack direction="vertical" spacing="lg">
                    <div className="flex justify-between items-center">
                      <h2 className="text-2xl font-semibold">Schema Fields</h2>
                      <Button variant="primary" onClick={addField}>
                        + Add Field
                      </Button>
                    </div>
                    
                    {schemaForm.fields.length === 0 ? (
                      <div className="text-center py-12 text-gray-500">
                        <div className="text-4xl mb-4">🗂️</div>
                        <p>No fields defined yet. Add a field to get started.</p>
                      </div>
                    ) : (
                      <Stack direction="vertical" spacing="md">
                        {schemaForm.fields.map((field, index) => (
                          <motion.div
                            key={field.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="p-4 bg-gray-800/50 border border-gray-600/30 rounded-lg"
                          >
                            <Stack direction="vertical" spacing="md">
                              <div className="flex justify-between items-center">
                                <h4 className="font-medium text-white">Field {index + 1}</h4>
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  onClick={() => removeField(index)}
                                  className="text-red-400 hover:text-red-300"
                                >
                                  Remove
                                </Button>
                              </div>
                              
                              <Grid cols={{ xs: 1, md: 3 }} gap="md">
                                <Input
                                  id={`field-name-${index}`}
                                  label="Field Name"
                                  value={field.name}
                                  onChange={(e) => updateField(index, { name: e.target.value })}
                                  placeholder="e.g., Level"
                                  required
                                />
                                
                                <Select
                                  id={`field-type-${index}`}
                                  label="Data Type"
                                  value={field.type}
                                  onChange={(e) => updateField(index, { type: e.target.value as any })}
                                  options={FIELD_TYPES}
                                  required
                                />
                                
                                <div className="flex items-center space-x-4 pt-6">
                                  <label className="flex items-center space-x-2 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={field.required}
                                      onChange={(e) => updateField(index, { required: e.target.checked })}
                                      className="rounded border-gray-600 text-blue-500 focus:ring-blue-500"
                                    />
                                    <span className="text-sm text-gray-300">Required</span>
                                  </label>
                                </div>
                              </Grid>
                              
                              <Textarea
                                id={`field-description-${index}`}
                                label="Description (Optional)"
                                value={field.description || ''}
                                onChange={(e) => updateField(index, { description: e.target.value })}
                                placeholder="Describe this field..."
                                rows={2}
                              />
                              
                              {/* Validation Rules */}
                              {(field.type === 'string' || field.type === 'number') && (
                                <div className="bg-gray-900/50 p-3 rounded border border-gray-700/30">
                                  <h5 className="text-sm font-medium text-gray-300 mb-2">Validation Rules</h5>
                                  <Grid cols={{ xs: 1, md: 2 }} gap="sm">
                                    {field.type === 'number' && (
                                      <>
                                        <Input
                                          id={`field-min-${index}`}
                                          label="Minimum Value"
                                          type="number"
                                          value={field.validation?.min || ''}
                                          onChange={(e) => updateField(index, {
                                            validation: { ...field.validation, min: Number(e.target.value) }
                                          })}
                                          placeholder="0"
                                        />
                                        <Input
                                          id={`field-max-${index}`}
                                          label="Maximum Value"
                                          type="number"
                                          value={field.validation?.max || ''}
                                          onChange={(e) => updateField(index, {
                                            validation: { ...field.validation, max: Number(e.target.value) }
                                          })}
                                          placeholder="100"
                                        />
                                      </>
                                    )}
                                    {field.type === 'string' && (
                                      <div className="md:col-span-2">
                                        <Input
                                          id={`field-enum-${index}`}
                                          label="Allowed Values (comma-separated)"
                                          value={field.validation?.enum?.join(', ') || ''}
                                          onChange={(e) => updateField(index, {
                                            validation: { 
                                              ...field.validation, 
                                              enum: e.target.value.split(',').map(v => v.trim()).filter(Boolean)
                                            }
                                          })}
                                          placeholder="common, rare, epic, legendary"
                                        />
                                      </div>
                                    )}
                                  </Grid>
                                </div>
                              )}
                            </Stack>
                          </motion.div>
                        ))}
                      </Stack>
                    )}
                  </Stack>
                </Card>

                {/* Save Actions */}
                <Card variant="outlined" size="md">
                  <Stack direction="horizontal" justify="between" align="center">
                    <Button
                      variant="ghost"
                      onClick={() => setViewMode('list')}
                    >
                      Cancel
                    </Button>
                    
                    <Button
                      variant="primary"
                      onClick={saveSchema}
                      disabled={saving || !schemaForm.name || !schemaForm.category || schemaForm.fields.length === 0}
                      className="min-w-[120px]"
                    >
                      {saving ? (
                        <div className="flex items-center">
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                          Saving...
                        </div>
                      ) : (
                        `${viewMode === 'create' ? 'Create' : 'Update'} Schema`
                      )}
                    </Button>
                  </Stack>
                </Card>
              </Stack>
            </motion.div>
          )}

          {viewMode === 'preview' && selectedSchema && (
            <motion.div
              key="preview"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <Stack direction="vertical" spacing="lg">
                <Card variant="cosmic" size="lg" glowing>
                  <Stack direction="vertical" spacing="lg">
                    <div className="flex justify-between items-start">
                      <div>
                        <h2 className="text-3xl font-bold text-white">{selectedSchema.name}</h2>
                        <p className="text-gray-400 capitalize">{selectedSchema.category} • v{selectedSchema.version}</p>
                      </div>
                      <Button variant="primary" onClick={() => startEditSchema(selectedSchema)}>
                        Edit Schema
                      </Button>
                    </div>
                    
                    <p className="text-gray-300">{selectedSchema.description}</p>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className="text-gray-400">Fields:</span>
                        <div className="text-white font-medium">{selectedSchema.fields.length}</div>
                      </div>
                      <div>
                        <span className="text-gray-400">Games Using:</span>
                        <div className="text-white font-medium">{selectedSchema.gamesUsing.length}</div>
                      </div>
                      <div>
                        <span className="text-gray-400">Last Updated:</span>
                        <div className="text-white font-medium">{selectedSchema.updatedAt.toLocaleDateString()}</div>
                      </div>
                    </div>
                  </Stack>
                </Card>

                <Grid cols={{ xs: 1, lg: 2 }} gap="lg">
                  {/* Field Definitions */}
                  <Card variant="cosmic" size="lg" glowing>
                    <Stack direction="vertical" spacing="lg">
                      <h3 className="text-xl font-semibold">Field Definitions</h3>
                      <Stack direction="vertical" spacing="md">
                        {selectedSchema.fields.map((field) => (
                          <div key={field.id} className="p-4 bg-gray-800/50 border border-gray-600/30 rounded-lg">
                            <div className="flex justify-between items-start mb-2">
                              <div>
                                <h4 className="font-medium text-white flex items-center">
                                  {field.name}
                                  {field.required && <span className="text-red-400 ml-1">*</span>}
                                </h4>
                                <p className="text-sm text-gray-400 capitalize">{field.type}</p>
                              </div>
                              <div className="text-xs text-gray-500">
                                {FIELD_TYPES.find(t => t.value === field.type)?.icon}
                              </div>
                            </div>
                            {field.description && (
                              <p className="text-sm text-gray-300 mb-2">{field.description}</p>
                            )}
                            {field.validation && (
                              <div className="text-xs text-gray-400">
                                {field.validation.min !== undefined && `Min: ${field.validation.min}`}
                                {field.validation.max !== undefined && ` Max: ${field.validation.max}`}
                                {field.validation.enum && ` Options: ${field.validation.enum.join(', ')}`}
                              </div>
                            )}
                          </div>
                        ))}
                      </Stack>
                    </Stack>
                  </Card>

                  {/* Sample Data Preview */}
                  <Card variant="cosmic" size="lg" glowing>
                    <Stack direction="vertical" spacing="lg">
                      <h3 className="text-xl font-semibold">Sample Data Preview</h3>
                      <div className="bg-gray-900/50 p-4 rounded-lg border border-gray-700/30">
                        <pre className="text-sm text-gray-300 overflow-x-auto">
                          {JSON.stringify(generatePreviewData(selectedSchema), null, 2)}
                        </pre>
                      </div>
                      <div className="text-xs text-gray-400">
                        This is how data conforming to this schema might look when serialized as JSON.
                      </div>
                    </Stack>
                  </Card>
                </Grid>

                {selectedSchema.gamesUsing.length > 0 && (
                  <Card variant="outlined" size="lg">
                    <Stack direction="vertical" spacing="md">
                      <h3 className="text-xl font-semibold">Games Using This Schema</h3>
                      <Grid cols={{ xs: 1, md: 3 }} gap="md">
                        {selectedSchema.gamesUsing.map((gameId) => (
                          <div key={gameId} className="p-3 bg-gray-800/30 rounded-lg border border-gray-600/30">
                            <div className="font-medium text-white capitalize">{gameId.replace('-', ' ')}</div>
                            <div className="text-sm text-gray-400">Active Integration</div>
                          </div>
                        ))}
                      </Grid>
                    </Stack>
                  </Card>
                )}
              </Stack>
            </motion.div>
          )}
        </AnimatePresence>
      </Stack>
    </Container>
  );
}