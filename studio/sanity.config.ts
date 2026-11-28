import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {visionTool} from '@sanity/vision'
import {TrashIcon} from '@sanity/icons/Trash'
import {schemaTypes} from './schemaTypes'
import {ClearDrawing} from './components/ClearDrawing'

export default defineConfig({
  name: 'default',
  title: 'embossed-paper',

  projectId: '3x555lnx',
  dataset: 'production',

  plugins: [
    structureTool({
      // Artists, in the order the site lists them.
      structure: (S) =>
        S.list()
          .title('Content')
          .items([
            S.listItem()
              .title('Artists')
              .schemaType('artist')
              .child(
                S.documentTypeList('artist')
                  .title('Artists')
                  .defaultOrdering([
                    {field: 'sortOrder', direction: 'asc'},
                    {field: 'name', direction: 'asc'},
                  ]),
              ),
            // The info text: a single document, opened directly.
            S.listItem().title('Info').id('info').child(S.document().schemaType('info').documentId('info').title('Info')),
            // The gallery's images: likewise one document.
            S.listItem()
              .title('Gallery')
              .id('gallery')
              .child(S.document().schemaType('gallery').documentId('gallery').title('Gallery')),
            // The sheet's settings: likewise one document.
            S.listItem()
              .title('Settings')
              .id('settings')
              .child(S.document().schemaType('settings').documentId('settings').title('Settings')),
            // A button that clears the site's live drawing for everyone.
            S.listItem()
              .title('Live drawing')
              .id('live-drawing')
              .icon(TrashIcon)
              .child(S.component(ClearDrawing).id('live-drawing').title('Live drawing')),
            // Happenings, newest first.
            S.listItem()
              .title('Happenings')
              .schemaType('event')
              .child(S.documentTypeList('event').title('Happenings').defaultOrdering([{field: 'date', direction: 'desc'}])),
          ]),
    }),
    visionTool(),
  ],

  schema: {
    types: schemaTypes,
    // Info, Gallery and Settings are one document each (all in the Content
    // list), so there's nothing to create.
    templates: (templates) => templates.filter((t) => !['info', 'gallery', 'settings'].includes(t.schemaType)),
  },
  document: {
    actions: (actions, {schemaType}) =>
      ['info', 'gallery', 'settings'].includes(schemaType)
        ? actions.filter((a) => !['duplicate', 'delete', 'unpublish'].includes(a.action ?? ''))
        : actions,
  },
})
