# Tact compatibility example

`empty.tact` is retained as a syntax/reference sample only. The official Tact
compiler repository currently labels Tact deprecated and recommends Tolk.
Accordingly, this workspace does not install its compiler or run this sample
in CI.

Before maintaining an existing Tact project, check the compiler's current
support status and perform a dependency audit in an isolated workspace. See
[`../README.md`](../README.md) for the reason this project does not pin the
compiler package.
