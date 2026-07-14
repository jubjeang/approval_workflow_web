const toArray = (value) => (Array.isArray(value) ? value : [])

const normalizeCode = (value) => {
  if (typeof value !== 'string') return ''
  return value.trim().toLowerCase()
}

export const extractRoleCodes = (user) =>
  toArray(user?.roles)
    .map((role) => {
      if (typeof role === 'string') return role
      return role?.role_code || role?.role_name || role?.name || role?.code || role?.role || ''
    })
    .map(normalizeCode)
    .filter(Boolean)

export const extractPermissionCodes = (source) =>
  toArray(source?.permissions)
    .map((perm) => {
      if (typeof perm === 'string') return perm

      const permCode = perm?.perm_code || perm?.permission_code || perm?.code || perm?.name
      if (permCode) return permCode

      if (perm?.resource && perm?.action) {
        return `${perm.resource}:${perm.action}`
      }

      return ''
    })
    .map(normalizeCode)
    .filter(Boolean)

export const userHasRole = (user, role) => extractRoleCodes(user).includes(normalizeCode(role))

export const userHasPermission = (source, permission) =>
  extractPermissionCodes(source).includes(normalizeCode(permission))
