/** The starting code of a code question: the function the grader will call. */
export function codeStub(question: Question) {
  const name = question.signature?.signature ?? 'solve'
  const argCount = question.signature?.arg_nums ?? 1
  const args = Array.from({ length: argCount }, (_, i) => `arg${i + 1}`).join(', ')
  return `def ${name}(${args}):\n    pass\n`
}
