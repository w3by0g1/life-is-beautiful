import {useCallback, useEffect, useState} from 'react'
import {Box, Button, Card, Flex, Heading, Stack, Text} from '@sanity/ui'
import {TrashIcon} from '@sanity/icons/Trash'
import {useClient} from 'sanity'

// The live drawing's Firebase database (see src/liveSketch.js in the site).
const DB = 'https://life-is-beautiful-sketches-default-rtdb.europe-west1.firebasedatabase.app'

// The private document holding the clear key (its id has a dot in it, so it
// isn't readable through the public API, only by people signed in here).
const SECRET_ID = 'secrets.liveDrawing'

const SERVER_TIME = {'.sv': 'timestamp'}

const when = (ms: number) =>
  new Date(ms).toLocaleString(undefined, {dateStyle: 'medium', timeStyle: 'short'})

// "Live drawing" in the Content list: clears everything drawn on the site's
// sheet, for everyone, at once. Every open page wipes its sheet as soon as
// the clear lands (it watches clearedAt), and strokes drawn before it are
// never shown again. A clear is allowed by the database's rules only together
// with the clear key (see firebase/database.rules.json).
export function ClearDrawing() {
  const client = useClient({apiVersion: '2025-02-19'})
  const [lastCleared, setLastCleared] = useState<number | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{tone: 'positive' | 'critical'; text: string} | null>(null)

  const loadLastCleared = useCallback(async () => {
    try {
      const res = await fetch(`${DB}/clearedAt.json`)
      const at = await res.json()
      setLastCleared(typeof at === 'number' ? at : null)
    } catch {
      setLastCleared(null)
    }
  }, [])

  useEffect(() => {
    loadLastCleared()
  }, [loadLastCleared])

  const clear = async () => {
    setBusy(true)
    setMessage(null)
    try {
      const secret = await client.getDocument(SECRET_ID)
      const key = secret?.clearKey
      if (typeof key !== 'string' || !key) throw new Error('The clear key is missing from the Studio.')
      // One update, so the key's stamp and clearedAt share the same server time.
      const res = await fetch(`${DB}/.json`, {
        method: 'PATCH',
        body: JSON.stringify({[`clears/${key}`]: SERVER_TIME, clearedAt: SERVER_TIME}),
      })
      if (!res.ok) throw new Error(res.status === 401 ? 'The database refused the clear key.' : `The database answered ${res.status}.`)
      setMessage({tone: 'positive', text: 'Cleared. The drawing is gone for everyone.'})
      await loadLastCleared()
    } catch (err) {
      setMessage({tone: 'critical', text: `Couldn't clear the drawing: ${(err as Error).message}`})
    } finally {
      setBusy(false)
      setConfirming(false)
    }
  }

  return (
    <Box padding={4}>
      <Stack gap={4} style={{maxWidth: 520}}>
        <Heading size={2}>Live drawing</Heading>
        <Text muted>
          Wipes everything drawn on the site&apos;s paper, for everyone. Anyone with the site open
          sees their sheet go blank straight away.
        </Text>
        {lastCleared !== null && (
          <Text size={1} muted>
            Last cleared {when(lastCleared)}
          </Text>
        )}
        {confirming ? (
          <Card padding={3} radius={2} tone="caution" border>
            <Stack gap={3}>
              <Text>Clear the drawing for everyone? This can&apos;t be undone.</Text>
              <Flex gap={2}>
                <Button
                  tone="critical"
                  icon={TrashIcon}
                  text={busy ? 'Clearing…' : 'Yes, clear it'}
                  disabled={busy}
                  onClick={clear}
                />
                <Button mode="ghost" text="Cancel" disabled={busy} onClick={() => setConfirming(false)} />
              </Flex>
            </Stack>
          </Card>
        ) : (
          <Flex>
            <Button
              tone="critical"
              icon={TrashIcon}
              text="Clear the drawing"
              onClick={() => {
                setMessage(null)
                setConfirming(true)
              }}
            />
          </Flex>
        )}
        {message && (
          <Card padding={3} radius={2} tone={message.tone} border>
            <Text size={1}>{message.text}</Text>
          </Card>
        )}
      </Stack>
    </Box>
  )
}
