import { useContext, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { toast } from 'react-toastify'
import { ImagePlus, Trash2, X } from 'lucide-react'
import { AdminContext } from '../../context/AdminContext.jsx'

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_BYTES = 10 * 1024 * 1024

const primaryBtn =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60'
const secondaryBtn =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60'

// Asks Cloudinary for a smaller copy of the photo, so the page loads quickly
const resized = (url, options) => url.replace('/image/upload/', `/image/upload/${options}/`)

// Drawn directly on the page body, so a faded (cancelled) treatment does not fade the window too
const Overlay = ({ label, children }) =>
  createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label={label}>
      {children}
    </div>,
    document.body
  )

// ---------- Choose, preview and upload ----------
const UploadModal = ({ patientId, treatmentId, onClose, onUploaded }) => {
  const { getPhotoUploadSignature, savePhoto } = useContext(AdminContext)
  const [items, setItems] = useState([]) // { key, file, preview, status, error, publicId }
  const [uploading, setUploading] = useState(false)
  const previews = useRef([])

  // Free the preview memory when the window closes
  useEffect(() => {
    const urls = previews.current
    return () => urls.forEach((url) => URL.revokeObjectURL(url))
  }, [])

  const update = (key, changes) => setItems((list) => list.map((i) => (i.key === key ? { ...i, ...changes } : i)))

  const handleFiles = (e) => {
    const added = []
    Array.from(e.target.files || []).forEach((file) => {
      if (!ALLOWED_TYPES.includes(file.type)) toast.error(`${file.name}: only JPG, PNG or WebP photos are allowed`)
      else if (file.size > MAX_BYTES) toast.error(`${file.name}: the photo is larger than 10 MB`)
      else {
        const preview = URL.createObjectURL(file)
        previews.current.push(preview)
        added.push({ key: preview, file, preview, status: 'ready', error: '', publicId: '' })
      }
    })
    setItems((list) => [...list, ...added])
    e.target.value = ''
  }

  // The file goes straight from the browser to Cloudinary. Our server only signs and records it.
  const uploadOne = async (item) => {
    let publicId = item.publicId
    if (!publicId) {
      const signed = await getPhotoUploadSignature(treatmentId, { patientId })
      if (!signed.success) return signed.message

      const body = new FormData()
      Object.entries(signed.fields).forEach(([name, value]) => body.append(name, value))
      body.append('file', item.file)
      try {
        const response = await fetch(signed.uploadUrl, { method: 'POST', body })
        const result = await response.json()
        if (!response.ok) return result.error?.message || 'Cloudinary rejected the photo'
        publicId = result.public_id
      } catch {
        return 'Could not reach Cloudinary. Check your internet connection.'
      }
      // Remember it, so a retry only saves the record and does not upload the file again
      update(item.key, { publicId })
    }
    const saved = await savePhoto(treatmentId, { patientId, publicId })
    return saved.success ? '' : saved.message
  }

  const handleUpload = async () => {
    setUploading(true)
    let failed = 0
    let done = 0
    for (const item of items.filter((i) => i.status !== 'done')) {
      update(item.key, { status: 'uploading', error: '' })
      const error = await uploadOne(item)
      update(item.key, { status: error ? 'failed' : 'done', error })
      if (error) failed += 1
      else done += 1
    }
    setUploading(false)
    if (done) onUploaded()
    if (failed) toast.error(`${failed} photo(s) could not be uploaded`)
    else {
      toast.success(`${done} photo(s) uploaded`)
      onClose()
    }
  }

  const pending = items.filter((i) => i.status !== 'done').length

  return (
    <Overlay label="Add photos">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-lg">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Add photos</h2>
          <button type="button" onClick={onClose} disabled={uploading} aria-label="Close" className="text-slate-400 hover:text-slate-600 disabled:opacity-40">
            <X className="h-5 w-5" />
          </button>
        </div>

        <input
          type="file"
          multiple
          accept={ALLOWED_TYPES.join(',')}
          onChange={handleFiles}
          disabled={uploading}
          aria-label="Choose photos"
          className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border file:border-slate-300 file:bg-white file:px-3 file:py-2 file:text-sm file:font-medium file:text-slate-700"
        />
        <p className="mt-1 text-xs text-slate-500">JPG, PNG or WebP, up to 10 MB each.</p>

        {items.length > 0 && (
          <ul className="mt-4 grid grid-cols-3 gap-3">
            {items.map((item) => (
              <li key={item.key}>
                <div className="relative">
                  <img src={item.preview} alt={item.file.name} className="aspect-square w-full rounded-lg border border-slate-200 object-cover" />
                  {!uploading && item.status !== 'done' && (
                    <button
                      type="button"
                      onClick={() => setItems((list) => list.filter((i) => i.key !== item.key))}
                      aria-label={`Remove ${item.file.name}`}
                      className="absolute right-1 top-1 rounded-full bg-white/90 p-1 text-slate-700 shadow"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <p className={`mt-1 text-xs ${item.status === 'failed' ? 'text-red-600' : 'text-slate-500'}`}>
                  {item.status === 'uploading' && 'Uploading...'}
                  {item.status === 'done' && 'Uploaded'}
                  {item.status === 'failed' && item.error}
                </p>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={uploading} className={secondaryBtn}>
            Close
          </button>
          <button type="button" onClick={handleUpload} disabled={uploading || pending === 0} className={primaryBtn}>
            {uploading ? 'Uploading...' : `Upload${pending ? ` (${pending})` : ''}`}
          </button>
        </div>
      </div>
    </Overlay>
  )
}

// ---------- Large view and delete ----------
const PhotoViewer = ({ photo, onClose, onDeleted }) => {
  const { deletePhoto } = useContext(AdminContext)
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const handleDelete = async () => {
    setDeleting(true)
    const res = await deletePhoto(photo._id)
    setDeleting(false)
    if (res.success) {
      toast.success(res.message || 'Photo deleted')
      onDeleted()
    } else {
      toast.error(res.message || 'Could not delete the photo')
    }
  }

  return (
    <Overlay label="Treatment photo">
      <div className="w-full max-w-3xl rounded-xl bg-white p-4 shadow-lg">
        <div className="mb-3 flex justify-end">
          <button type="button" onClick={onClose} disabled={deleting} aria-label="Close" className="text-slate-400 hover:text-slate-600">
            <X className="h-5 w-5" />
          </button>
        </div>
        <img src={resized(photo.secureUrl, 'c_limit,w_1600,h_1600,q_auto,f_auto')} alt="Treatment" className="max-h-[70vh] w-full object-contain" />
        <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
          {confirming ? (
            <>
              <p className="mr-auto text-sm text-slate-700">Delete this photo permanently?</p>
              <button type="button" onClick={() => setConfirming(false)} disabled={deleting} className={secondaryBtn}>
                Keep
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Yes, delete'}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-red-300 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4" /> Delete
            </button>
          )}
        </div>
      </div>
    </Overlay>
  )
}

// ---------- The Add photos button and gallery of one treatment ----------
const TreatmentPhotos = ({ patientId, treatmentId, photos, canUpload, onChanged }) => {
  const [adding, setAdding] = useState(false)
  const [viewing, setViewing] = useState(null)

  if (!canUpload && photos.length === 0) return null

  return (
    <div className="mt-3 border-t border-slate-100 pt-3">
      {canUpload && (
        <button type="button" onClick={() => setAdding(true)} className={secondaryBtn}>
          <ImagePlus className="h-4 w-4" /> Add Photos
        </button>
      )}

      {photos.length > 0 && (
        <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
          {photos.map((photo, index) => (
            <li key={photo._id}>
              <button type="button" onClick={() => setViewing(photo)} aria-label={`View photo ${index + 1}`} className="block w-full">
                <img
                  src={resized(photo.secureUrl, 'c_fill,w_300,h_300,q_auto,f_auto')}
                  alt={`Treatment photo ${index + 1}`}
                  loading="lazy"
                  className="aspect-square w-full rounded-lg border border-slate-200 object-cover hover:opacity-90"
                />
              </button>
            </li>
          ))}
        </ul>
      )}

      {adding && <UploadModal patientId={patientId} treatmentId={treatmentId} onClose={() => setAdding(false)} onUploaded={onChanged} />}
      {viewing && (
        <PhotoViewer
          photo={viewing}
          onClose={() => setViewing(null)}
          onDeleted={() => {
            setViewing(null)
            onChanged()
          }}
        />
      )}
    </div>
  )
}

export default TreatmentPhotos